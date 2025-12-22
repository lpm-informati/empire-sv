const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../../models/user');

const JWT_SECRET = process.env.JWT_SECRET || 'clave_secreta';

// --- RUTAS PÚBLICAS (Login y Registro Inicial) ---
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ error: 'Contraseña incorrecta' });
    const payload = { id: user._id, name: user.name, role: user.role, assignedBranch: user.assignedBranch };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '1d' });
    res.json({ token, user: payload });
  } catch (error) { res.status(500).json({ error: 'Error del servidor' }); }
});

router.post('/register', async (req, res) => {
  const { name, email, password, role, assignedBranch } = req.body;
  try {
      const userExists = await User.findOne({ email });
      if (userExists) return res.status(400).json({ message: 'El correo ya está registrado' });
      const hashedPassword = await bcrypt.hash(password, 10);
      const newUser = new User({ name, email, password: hashedPassword, role: role || 'caja', assignedBranch: role === 'caja' ? assignedBranch : undefined });
      await newUser.save();
      res.status(201).json({ message: 'Usuario creado con éxito' });
  } catch (error) { res.status(500).json({ message: 'Error al registrar usuario' }); }
});


// --- RUTAS DE ADMINISTRACIÓN DE USUARIOS ---
router.get('/users', async (req, res) => {
    try {
        const users = await User.find().select('-password');
        res.json(users);
    } catch (error) { res.status(500).json({ message: 'Error del servidor' }); }
});

router.delete('/users/:id', async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ message: 'Usuario no encontrado' });
        await user.deleteOne();
        res.json({ message: 'Usuario eliminado correctamente' });
    } catch (error) { res.status(500).json({ message: 'Error del servidor' }); }
});

// ✅ RUTA PARA ACTUALIZAR USUARIO
router.put('/users/:id', async (req, res) => {
    const { name, email, role, assignedBranch, password } = req.body;
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ message: 'Usuario no encontrado' });

        user.name = name;
        user.email = email;
        user.role = role;
        user.assignedBranch = role === 'admin' ? undefined : assignedBranch;

        if (password && password.length > 0) {
            user.password = await bcrypt.hash(password, 10);
        }
        await user.save();
        res.json({ message: 'Usuario actualizado correctamente.' });
    } catch (error) {
        if (error.code === 11000) return res.status(400).json({ message: 'El correo ya está en uso.' });
        res.status(500).json({ message: 'Error del servidor al actualizar.' });
    }
});

module.exports = router;