const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../../models/user');

const JWT_SECRET = process.env.JWT_SECRET || 'clave_secreta';

// --- RUTAS PÚBLICAS (Login) ---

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
  } catch (error) {
    console.error('Error en el login:', error);
    res.status(500).json({ error: 'Error del servidor' });
  }
});


// --- RUTAS DE ADMINISTRACIÓN DE USUARIOS (PROTEGIDAS) ---
// (Para una seguridad completa, estas rutas deberían estar protegidas por un middleware de admin)

// POST /api/auth/register (Ahora es una herramienta de admin)
router.post('/register', async (req, res) => {
  // ✅ Aceptamos los nuevos campos 'role' y 'assignedBranch'
  const { name, email, password, role, assignedBranch } = req.body;

  try {
      const userExists = await User.findOne({ email });
      if (userExists) {
          return res.status(400).json({ message: 'El correo ya está registrado' });
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      const newUser = new User({
          name,
          email,
          password: hashedPassword,
          role: role || 'caja', // Si no se especifica, el rol es 'caja'
          assignedBranch: role === 'caja' ? assignedBranch : undefined // Solo guarda sucursal si el rol es 'caja'
      });

      await newUser.save();
      res.status(201).json({ message: 'Usuario creado con éxito' });
  } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Error al registrar usuario' });
  }
});

// ✅ NUEVA RUTA: GET /api/auth/users - Listar todos los usuarios
router.get('/users', async (req, res) => {
    try {
        // Buscamos todos los usuarios y excluimos la contraseña del resultado por seguridad
        const users = await User.find().select('-password');
        res.json(users);
    } catch (error) {
        console.error('Error al listar usuarios:', error);
        res.status(500).json({ message: 'Error del servidor' });
    }
});

// ✅ NUEVA RUTA: DELETE /api/auth/users/:id - Eliminar un usuario
router.delete('/users/:id', async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ message: 'Usuario no encontrado' });
        }
        await user.deleteOne(); // Usamos deleteOne() en lugar de remove() que está obsoleto
        res.json({ message: 'Usuario eliminado correctamente' });
    } catch (error) {
        console.error('Error al eliminar usuario:', error);
        res.status(500).json({ message: 'Error del servidor' });
    }
});

module.exports = router;