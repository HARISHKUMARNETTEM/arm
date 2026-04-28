import os
import glob
import faiss
import numpy as np
from sentence_transformers import SentenceTransformer

class PolicyRAGService:
    """
    Retrieval-Augmented Generation (RAG) Service
    Indexes text files from the policies/ folder into a FAISS vector database.
    Retrieves the most logically relevant policy chunks to ground the LLM's response.
    """
    def __init__(self, policy_dir="policies"):
        self.policy_dir = os.path.join(os.path.dirname(__file__), policy_dir)
        print("Loading RAG SentenceTransformer (all-MiniLM-L6-v2)...")
        self.encoder = SentenceTransformer("all-MiniLM-L6-v2")
        self.index = None
        self.documents = []
        
        self.build_index()

    def build_index(self):
        """Loads txt files and builds the FAISS index."""
        if not os.path.exists(self.policy_dir):
            os.makedirs(self.policy_dir)
            
        file_paths = glob.glob(os.path.join(self.policy_dir, "*.txt"))
        
        for path in file_paths:
            with open(path, "r", encoding="utf-8") as f:
                content = f.read()
                # Simple chunking by paragraph
                chunks = [c.strip() for c in content.split("\n\n") if len(c.strip()) > 20]
                self.documents.extend(chunks)
                
        if not self.documents:
            print("No policies found in 'policies/' folder. RAG index is empty.")
            return

        print(f"Indexing {len(self.documents)} policy chunks into FAISS...")
        
        # Encode documents
        embeddings = self.encoder.encode(self.documents, convert_to_numpy=True)
        
        # Build FAISS Index (L2 distance)
        dimension = embeddings.shape[1]
        self.index = faiss.IndexFlatL2(dimension)
        self.index.add(embeddings)
        print("FAISS Index build complete.")

    def retrieve_context(self, query: str, top_k: int = 2) -> str:
        """
        Retrieves the top-k most relevant policy chunks for a given query.
        Returns an empty string if no relevant docs.
        """
        if not self.index or not self.documents:
            return ""
            
        query_embedding = self.encoder.encode([query], convert_to_numpy=True)
        distances, indices = self.index.search(query_embedding, top_k)
        
        # Filter out bad matches (using an arbitrary L2 distance threshold, usually < 1.5 is okay for normalized, but MiniLM isn't strictly normalized to 1)
        # We will just take the top matches blindly for now to ensure policies kick in.
        retrieved_texts = []
        for i in range(top_k):
            idx = indices[0][i]
            if idx < len(self.documents):
                retrieved_texts.append(self.documents[idx])
                
        if retrieved_texts:
            return " | STORE POLICY CONTEXT: " + " ".join(retrieved_texts)
        return ""

if __name__ == "__main__":
    rag = PolicyRAGService()
    print("\n--- Testing RAG ---")
    query = "The item is broken, I want my money back."
    print("Query:", query)
    print("Retrieved Context:", rag.retrieve_context(query))
