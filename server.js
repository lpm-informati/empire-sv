require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const xlsx = require('xlsx');
const nodemailer = require("nodemailer");
const jwt = require('jsonwebtoken');

// Importamos modelos y rutas
const user = require('./models/user'); 
const facturaRoutes = require('./routes/api/factura');
const authRoutes = require('./routes/api/auth');

const app = express();
const PORT = process.env.PORT || 5000;

// Configuración de CORS
app.use(cors({
  origin: "*",
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true
}));

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Middleware de autenticación
const authMiddleware = (req, res, next) => {
  const authHeader = req.header('Authorization');
  if (!authHeader) {
    return res.status(401).json({ msg: 'No hay token, autorización denegada' });
  }
  const token = authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({ msg: 'Formato de token no válido' });
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded.user;
    next();
  } catch (err) {
    res.status(401).json({ msg: 'Token no es válido' });
  }
};

// Conexión a MongoDB Atlas
mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => console.log("Conectado a MongoDB Atlas"))
  .catch(err => console.error("Error de conexión:", err));

// === RUTAS DE API ===
app.use('/api/auth', authRoutes);
app.use('/api/factura', facturaRoutes);

// Ruta de perfil de usuario
app.get('/api/auth/profile', authMiddleware, async (req, res) => {
  try {
    const userProfile = await user.findById(req.user.id).select('-password');
    if (!userProfile) {
      return res.status(404).json({ msg: 'Usuario no encontrado' });
    }
    res.json(userProfile);
  } catch (err) {
    console.error("Error en /api/auth/profile:", err.message);
    res.status(500).send('Error del Servidor');
  }
});

// --- RUTAS DE PRODUCTOS ---
const Producto = mongoose.model('Producto', new mongoose.Schema({
    title: String, 
    cost: String, 
    champa_unidad: Number, 
    champa_mayor: Number,
    mayorista_x10: Number,
    mayorista_x100: Number,
      pagina_unidad: Number,
    pagina_mayor: Number, 
    description: String, 
    category: String,
    champa_stock: Number, 
    mayorista_stock: Number, 
    img: String,gastronomicos_unidad: Number,
     gastronomicos_mayor: Number,
    gastronomicos_stock: Number,
    ProductGroup: String
}), 'POSProducts');

app.get('/api/productos', async (req, res) => {
    try {
        const productos = await Producto.find();
        res.json(productos);
    } catch (error) {
        res.status(500).json({ error: 'Error al obtener productos' });
    }
});

app.post('/api/productos', async (req, res) => {
  try {
    const nuevoProducto = new Producto(req.body);
    const guardado = await nuevoProducto.save();
    res.status(201).json(guardado);
  } catch (error) {
    console.error('Error al agregar producto:', error);
    res.status(500).json({ error: 'Error al agregar producto' });
  }
});

app.put('/api/productos/:id', async (req, res) => {
  try {
    const updated = await Producto.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Error al actualizar el producto' });
  }
});

app.delete('/api/productos/:id', async (req, res) => {
  try {
    await Producto.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: 'Producto eliminado correctamente' });
  } catch (error) {
    console.error('Error al eliminar producto:', error);
    res.status(500).json({ error: 'Error al eliminar el producto' });
  }
});

// --- RUTAS DE GASTOS ---
const gastoSchema = new mongoose.Schema({
  nombre: String, descripcion: String, total: Number,
  year: Number, month: Number, day: Number, branch: String, localDateString: { type: String, required: true }
});
const Gasto = mongoose.model('Gasto', gastoSchema, 'Gastos');

app.post('/api/gastos', async (req, res) => {
  try {
    const now = new Date();
    const localDateString = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const nuevo = new Gasto(req.body, localDateString);
    
    await nuevo.save();
    res.status(200).send(nuevo);
  } catch (err) {
    console.error('Error guardando gasto:', err);
    res.status(500).send('Error interno al guardar gasto');
  }
});

app.get('/api/gastos', async (req, res) => {
  try {
    const gastos = await Gasto.find();
    res.status(200).json(gastos);
  } catch (err) {
    console.error('Error al obtener gastos:', err);
    res.status(500).send('Error al obtener los gastos');
  }
});

app.delete('/api/gastos/:id', async (req, res) => {
  try {
    const result = await Gasto.findByIdAndDelete(req.params.id);
    if (!result) return res.status(404).send('Gasto no encontrado');
    res.status(200).send('Gasto eliminado');
  } catch (err) {
    console.error('Error eliminando gasto:', err);
    res.status(500).send('Error al eliminar gasto');
  }
});

// --- RUTAS DE VENTAS (SALES) ---
const saleSchema = new mongoose.Schema({
    items: Array, 
    total: Number, 
    paymentMethods: [{
        method: String,
        amount: Number
    }],
    paymentMethod: String, 
    year: Number, 
    month: Number, 
    day: Number, 
    time: String,
    user: String, 
    branch: String, 
    date: { type: Date, default: Date.now },
    localDateString: { type: String, required: true },
    // ✅ NUEVO CAMPO: Referencia al cliente de facturación
    facturaClienteId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'FacturaCliente',
        required: false
    }
});

const Sale = mongoose.model('Sale', saleSchema, 'Sales'); 
  
// ✅ ÚNICA MODIFICACIÓN EN ESTE ARCHIVO: RUTA POST DE VENTAS
app.post('/api/sales', async (req, res) => {
  try {
    // Recibimos 'clientDateTime' que envía el frontend
    const { items, total, paymentMethods, user, branch, clientDateTime } = req.body;
    
    
    
    if (!paymentMethods || !Array.isArray(paymentMethods) || paymentMethods.length === 0) {
        return res.status(400).json({ error: 'El método de pago es inválido o no fue proporcionado.' });
    }

    const localDateString = `${clientDateTime.year}-${String(clientDateTime.month).padStart(2, '0')}-${String(clientDateTime.day).padStart(2, '0')}`;

    const newSale = new Sale({
      items,
      total, 
      paymentMethods,
      user, 
      branch,
      // Usamos los datos del cliente para la fecha y hora
      year: clientDateTime.year,
      month: clientDateTime.month,
      day: clientDateTime.day,
      time: clientDateTime.time,
      // Mantenemos el campo 'date' con la fecha del servidor por consistencia interna
      date: new Date(),
      localDateString
    });

    await newSale.save();
    res.status(201).json({ message: 'Venta registrada con éxito' });
  } catch (err) {
    console.error('--- ERROR EN POST /api/sales ---');
    console.error('Fecha y Hora:', new Date().toISOString());
    console.error('Request Body:', JSON.stringify(req.body, null, 2));
    console.error('Error Object:', err);
    console.error('--- FIN DEL ERROR ---');
    res.status(500).json({ error: 'Error al guardar la venta' });
  }
});

app.get('/api/sales', async (req, res) => {
  try {
    // ✅ USA .populate() PARA TRAER LOS DATOS DEL CLIENTE
    const ventas = await Sale.find().populate('facturaClienteId').sort({ date: -1, time: -1 });
    res.json(ventas);
  } catch (err) {
    console.error('Error al obtener ventas:', err);
    res.status(500).json({ error: 'Error al obtener ventas' });
  }
});

app.delete('/api/sales/:id', async (req, res) => {
  try {
    await Sale.findByIdAndDelete(req.params.id);
    res.json({ message: 'Venta eliminada' });
  } catch (err) {
    res.status(500).json({ error: 'Error al eliminar venta' });
  }
});

app.put('/api/sales/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    const ventaActualizada = await Sale.findByIdAndUpdate(id, updates, { new: true });
    res.json(ventaActualizada);
  } catch (err) {
    console.error('Error al actualizar venta:', err);
    res.status(500).send('Error al actualizar venta');
  }
});

// --- RUTAS DE COTIZACIONES ---
const cotizacionSchema = new mongoose.Schema({
  items: Array, 
  total: Number, 
  paymentMethods: [{
      method: String,
      amount: Number
  }],
  user: String, 
  branch: String,
  date: { type: Date, default: Date.now },
  year: Number, month: Number, day: Number, time: String,localDateString: { type: String }
});

const Cotizacion = mongoose.model('Cotizacion', cotizacionSchema, 'Cotizaciones');

app.post('/api/cotizaciones', async (req, res) => {
  try {
    const { items, total, paymentMethods, user, branch, clientDateTime } = req.body;
    const localDateString = `${clientDateTime.year}-${String(clientDateTime.month).padStart(2, '0')}-${String(clientDateTime.day).padStart(2, '0')}`;
    const nuevaCotizacion = new Cotizacion({ 
        items, 
        total, 
        paymentMethods, 
        user, 
        branch,
        year: clientDateTime.year,
        month: clientDateTime.month,
        day: clientDateTime.day,
        time: clientDateTime.time,
        localDateString });
    await nuevaCotizacion.save();
    res.status(201).json({ message: 'Cotización registrada' });
  } catch (err) {
    console.error('--- ERROR EN POST /api/cotizaciones ---');
    console.error('Fecha y Hora:', new Date().toISOString());
    console.error('Request Body:', JSON.stringify(req.body, null, 2));
    console.error('Error Object:', err);
    console.error('--- FIN DEL ERROR ---');
    res.status(500).json({ error: 'Error al guardar la cotización' });
  }
});

// ✅ --- NUEVO: RUTAS PARA CLIENTES DE FACTURACIÓN ---
const facturaClienteSchema = new mongoose.Schema({
    rut: { type: String, required: true, unique: true },
    nombre: { type: String, required: true },
    giro: String,
    direccion: String,
    comuna: String
});
const FacturaCliente = mongoose.model('FacturaCliente', facturaClienteSchema, 'FacturaClientes');

app.get('/api/factura-clientes', async (req, res) => {
    try {
        const clientes = await FacturaCliente.find().sort({ nombre: 1 });
        res.json(clientes);
    } catch (err) { res.status(500).json({ error: 'Error al obtener clientes.' }); }
});

app.post('/api/factura-clientes', async (req, res) => {
    try {
        const nuevoCliente = new FacturaCliente(req.body);
        await nuevoCliente.save();
        res.status(201).json(nuevoCliente);
    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({ error: 'El RUT ingresado ya existe.' });
        }
        res.status(500).json({ error: 'Error al crear el cliente.' });
    }
});

// ✅ --- NUEVA RUTA: PUT /api/factura-clientes/:id - Actualizar un cliente ---
app.put('/api/factura-clientes/:id', async (req, res) => {
    try {
        const clienteActualizado = await FacturaCliente.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true } // new: true devuelve el documento actualizado
        );
        if (!clienteActualizado) {
            return res.status(404).json({ error: 'Cliente no encontrado.' });
        }
        res.json({ message: 'Cliente actualizado correctamente.', data: clienteActualizado });
    } catch (err) {
        // Manejar el error de RUT duplicado
        if (err.code === 11000) {
            return res.status(409).json({ error: 'El RUT ingresado ya pertenece a otro cliente.' });
        }
        res.status(500).json({ error: 'Error al actualizar el cliente.' });
    }
});

// También añadiremos una ruta DELETE para que puedas eliminar clientes
app.delete('/api/factura-clientes/:id', async (req, res) => {
    try {
        const clienteEliminado = await FacturaCliente.findByIdAndDelete(req.params.id);
        if (!clienteEliminado) {
            return res.status(404).json({ error: 'Cliente no encontrado.' });
        }
        res.json({ message: 'Cliente eliminado correctamente.' });
    } catch (err) {
        res.status(500).json({ error: 'Error al eliminar el cliente.' });
    }
});

// --- RUTAS PARA PRODUCTOS VIGILADOS (CIERRE ESPECIAL) ---
const trackedProductSchema = new mongoose.Schema({
    productTitle: {
        type: String,
        required: true,
        unique: true
    }
});

const TrackedProduct = mongoose.model('TrackedProduct', trackedProductSchema, 'TrackedProducts');

app.get('/api/tracked-products', async (req, res) => {
    try {
        const products = await TrackedProduct.find().sort({ productTitle: 1 });
        res.json(products);
    } catch (err) {
        console.error('Error al obtener productos vigilados:', err);
        res.status(500).json({ error: 'Error interno del servidor.' });
    }
});

app.post('/api/tracked-products', async (req, res) => {
    try {
        const { productTitle } = req.body;
        if (!productTitle) {
            return res.status(400).json({ error: 'El título del producto es requerido.' });
        }
        const newTrackedProduct = new TrackedProduct({ productTitle });
        await newTrackedProduct.save();
        res.status(201).json(newTrackedProduct);
    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({ error: 'Este producto ya está siendo vigilado.' });
        }
        console.error('Error al añadir producto vigilado:', err);
        res.status(500).json({ error: 'Error interno del servidor.' });
    }
});

app.delete('/api/tracked-products/:title', async (req, res) => {
    try {
        const title = decodeURIComponent(req.params.title);
        const result = await TrackedProduct.findOneAndDelete({ productTitle: title });
        
        if (!result) {
            return res.status(404).json({ error: 'Producto no encontrado en la lista de vigilancia.' });
        }
        res.status(200).json({ message: 'Producto quitado de la lista de vigilancia.' });
    } catch (err) {
        console.error('Error al eliminar producto vigilado:', err);
        res.status(500).json({ error: 'Error interno del servidor.' });
    }
});

// --- RUTAS PARA HISTORIAL DE CIERRES DE CAJA ---
const historialCierreSchema = new mongoose.Schema({
    // Identificadores únicos
    fecha: { type: String, required: true }, // 'YYYY-MM-DD'
    branch: { type: String, required: true },

    // "Foto" de los datos al momento de guardar
    montoApertura: Number,
    efectivoEnCaja: Number,
    totalVentas: Number,
    totalGastos: Number,
    totalEsperado: Number,
    diferencia: Number,
    
    // Guardamos los detalles para un reporte completo
    detallesVentas: [{
        metodo: String,
        total: Number
    }],
    detallesGastos: [{
        nombre: String,
        total: Number
    }],

    // Metadata
    guardadoPor: { type: String },
    guardadoEn: { type: Date, default: Date.now }
});

// Índice para asegurar que solo haya un cierre por día y sucursal
//historialCierreSchema.index({ fecha: 1, branch: 1 }, { unique: true });

const HistorialCierre = mongoose.model('HistorialCierre', historialCierreSchema, 'HistorialCierres');

// GET: Obtener todos los cierres guardados, del más reciente al más antiguo
app.get('/api/historial-cierres', async (req, res) => {
    try {
        const historial = await HistorialCierre.find().sort({ fecha: -1, branch: 1 });
        res.json(historial);
    } catch (err) {
        console.error('Error al obtener historial de cierres:', err);
        res.status(500).json({ error: 'Error interno del servidor.' });
    }
});

// Reemplaza tu ruta POST /api/historial-cierres con esta para que siempre cree un nuevo registro
app.post('/api/historial-cierres', async (req, res) => {
    try {
        // Ya no usamos upsert, simplemente creamos un nuevo documento cada vez
        const nuevoCierre = new HistorialCierre({
            ...req.body,
            guardadoEn: new Date()
        });
        await nuevoCierre.save();
        res.status(201).json({ message: 'Cierre guardado en el historial.', data: nuevoCierre });
    } catch (err) {
        console.error('Error al guardar en historial de cierres:', err);
        res.status(500).json({ error: 'Error interno del servidor.' });
    }
});

// --- RUTA PARA ENVIAR CORREO ---
app.post("/send-email", async (req, res) => {
  try {
      res.status(200).json({ success: true, message: "Correo (simulado) enviado con éxito" });
  } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: "Error al enviar el correo" });
  }
});

// Iniciar el servidor
app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});