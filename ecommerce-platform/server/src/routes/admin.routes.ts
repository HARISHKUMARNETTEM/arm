import { Router } from 'express';
import { getAllUsers, predictChurn } from '../controllers/admin.controller';

const router = Router();

router.get('/users', getAllUsers);
router.post('/predict/:userId', predictChurn);

export default router;
