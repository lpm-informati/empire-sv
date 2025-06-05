const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../../../models/user');

const JWT_SECRET = process.env.JWT_SECRET || 'clave_secreta';

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email });
  if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) return res.status(400).json({ error: 'Contraseña incorrecta' });

  const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: '1d' });

  res.json({
    token,
    user: {
      id: user._id,
      name: user.name,
      role: user.role,
      email: user.email
    }
  });
});

// POST /api/auth/register
router.post('/register', async (req, res) => {
  const { username, email, password } = req.body;

  try {
      // Verificar si el correo ya está registrado
      const userExists = await User.findOne({ email });
      if (userExists) {
          return res.status(400).json({ message: 'Usuario ya registrado' });
      }

      // Encriptar la contraseña
      const hashedPassword = await bcrypt.hash(password, 10);

      // Crear nuevo usuario
      const newUser = new User({
          username,
          email,
          password: hashedPassword
      });

      await newUser.save();
      res.status(201).json({ message: 'Usuario registrado con éxito' });
  } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Error al registrar usuario' });
  }
});

module.exports = router;
