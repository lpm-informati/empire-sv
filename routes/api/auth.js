const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../../models/user');

const JWT_SECRET = process.env.JWT_SECRET || 'clave_secreta';

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Contraseña incorrecta' });
    }
    
    // ✅ CAMBIO: Añadimos 'assignedBranch' al payload que se guarda en el token
    const payload = {
      id: user._id,
      name: user.name, // Añadimos el nombre para usarlo en el frontend
      role: user.role,
      assignedBranch: user.assignedBranch 
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '1d' });

    res.json({
      token,
      user: { // Enviamos de vuelta la información del usuario para el AuthContext
        id: user._id,
        name: user.name,
        role: user.role,
        email: user.email,
        assignedBranch: user.assignedBranch // Y la sucursal asignada
      }
    });

  } catch (error) {
    console.error('Error en el login:', error);
    res.status(500).json({ error: 'Error del servidor' });
  }
});

// POST /api/auth/register
router.post('/register', async (req, res) => {
  // En tu archivo original, la variable era 'username', la ajusto a 'name' para que coincida con el schema.
  const { name, email, password, role, assignedBranch } = req.body;

  try {
      const userExists = await User.findOne({ email });
      if (userExists) {
          return res.status(400).json({ message: 'El correo ya está registrado' });
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      const newUser = new User({
          name, // Ajustado de 'username' a 'name'
          email,
          password: hashedPassword,
          role, // Opcional: permite asignar rol al registrar
          assignedBranch // Opcional: permite asignar sucursal al registrar
      });

      await newUser.save();
      res.status(201).json({ message: 'Usuario registrado con éxito' });
  } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Error al registrar usuario' });
  }
});

module.exports = router;