require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const xlsx = require('xlsx');
const jwt = require('jsonwebtoken');

const user = require('./models/user'); 
const facturaRoutes = require('./routes/api/factura');
const authRoutes = require('./routes/api/auth');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: "*", methods: ['GET', 'POST', 'PUT', 'DELETE'], credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const authMiddleware = (req, res, next) => {
  const authHeader = req.header('Authorization');
  if (!authHeader) return res.status(401).json({ msg: 'No hay token' });
  const token = authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ msg: 'Token no válido' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded.user;
    next();
  } catch (err) { res.status(401).json({ msg: 'Token expirado' }); }
};

mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
    .then(() => console.log("Conectado a MongoDB Atlas"))
    .catch(err => console.error("Error de conexión:", err));

app.use('/api/auth', authRoutes);
app.use('/api/factura', facturaRoutes);
app.get('/api/auth/profile', authMiddleware, async (req, res) => {
  try {
    const userProfile = await user.findById(req.user.id).select('-password');
    if (!userProfile) return res.status(404).json({ msg: 'Usuario no encontrado' });
    res.json(userProfile);
  } catch (err) { res.status(500).send('Error Servidor'); }
});

// ✅ SCHEMA DE PRODUCTOS TOTALMENTE SIMPLIFICADO
const Producto = mongoose.model('Producto', new mongoose.Schema({
    title: String, 
    cost: Number, 
    precio_unidad: Number, 
    precio_mayor: Number,
    stock: Number, 
    ProductGroup: String,
    description: String, 
    img: String
}), 'POSProducts');

app.get('/api/productos', async (req, res) => {
    try { const productos = await Producto.find(); res.json(productos); } 
    catch (error) { res.status(500).json({ error: 'Error al obtener productos' }); }
});

app.post('/api/productos', async (req, res) => {
  try { const nuevoProducto = new Producto(req.body); const guardado = await nuevoProducto.save(); res.status(201).json(guardado); } 
  catch (error) { res.status(500).json({ error: 'Error al agregar' }); }
});

app.put('/api/productos/:id', async (req, res) => {
  try { const updated = await Producto.findByIdAndUpdate(req.params.id, req.body, { new: true }); res.json(updated); } 
  catch (err) { res.status(500).json({ error: 'Error al actualizar' }); }
});

app.delete('/api/productos/:id', async (req, res) => {
  try { await Producto.findByIdAndDelete(req.params.id); res.status(200).json({ message: 'Eliminado' }); } 
  catch (error) { res.status(500).json({ error: 'Error al eliminar' }); }
});

// --- RUTAS DE GASTOS ---
const Gasto = mongoose.model('Gasto', new mongoose.Schema({
  nombre: String, descripcion: String, total: Number,
  year: Number, month: Number, day: Number, branch: String, localDateString: { type: String }
}), 'Gastos');

app.post('/api/gastos', async (req, res) => {
  try {
    const now = new Date();
    const localDateString = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const nuevo = new Gasto({ ...req.body, localDateString });
    await nuevo.save(); res.status(200).send(nuevo);
  } catch (err) { res.status(500).send('Error'); }
});
app.get('/api/gastos', async (req, res) => { try { const g = await Gasto.find(); res.status(200).json(g); } catch (e) { res.status(500).send('err'); }});
app.delete('/api/gastos/:id', async (req, res) => { try { await Gasto.findByIdAndDelete(req.params.id); res.status(200).send('ok'); } catch (e) { res.status(500).send('err'); }});

// --- RUTAS DE VENTAS ---
const Sale = mongoose.model('Sale', new mongoose.Schema({
    items: Array, total: Number, paymentMethods: Array, paymentMethod: String, 
    year: Number, month: Number, day: Number, time: String, user: String, branch: String, 
    date: { type: Date, default: Date.now }, localDateString: String, facturaClienteId: { type: mongoose.Schema.Types.ObjectId, ref: 'FacturaCliente' }
}), 'Sales'); 

app.post('/api/sales', async (req, res) => {
  try {
    const { items, total, paymentMethods, user, branch, clientDateTime, facturaClienteId } = req.body;
    const localDateString = `${clientDateTime.year}-${String(clientDateTime.month).padStart(2, '0')}-${String(clientDateTime.day).padStart(2, '0')}`;
    const newSale = new Sale({ items, total, paymentMethods, user, branch, year: clientDateTime.year, month: clientDateTime.month, day: clientDateTime.day, time: clientDateTime.time, date: new Date(), localDateString, facturaClienteId });
    await newSale.save(); res.status(201).json({ message: 'Venta registrada' });
  } catch (err) { res.status(500).json({ error: 'Error' }); }
});
app.get('/api/sales', async (req, res) => { try { const v = await Sale.find().populate('facturaClienteId').sort({date:-1}); res.json(v); } catch (e) { res.status(500).json({e:'err'}); }});
app.delete('/api/sales/:id', async (req, res) => { try { await Sale.findByIdAndDelete(req.params.id); res.json({m:'ok'}); } catch (e) { res.status(500).json({e:'err'}); }});

// --- RUTAS DE COTIZACIONES ---
const Cotizacion = mongoose.model('Cotizacion', new mongoose.Schema({ items: Array, total: Number, paymentMethods: Array, user: String, branch: String, date: { type: Date, default: Date.now }, year: Number, month: Number, day: Number, time: String, localDateString: String }), 'Cotizaciones');
app.post('/api/cotizaciones', async (req, res) => {
  try {
    const { items, total, paymentMethods, user, branch, clientDateTime } = req.body;
    const localDateString = `${clientDateTime.year}-${String(clientDateTime.month).padStart(2, '0')}-${String(clientDateTime.day).padStart(2, '0')}`;
    const nuevaCotizacion = new Cotizacion({ items, total, paymentMethods, user, branch, year: clientDateTime.year, month: clientDateTime.month, day: clientDateTime.day, time: clientDateTime.time, localDateString });
    await nuevaCotizacion.save(); res.status(201).json({ message: 'Cotización registrada' });
  } catch (err) { res.status(500).json({ error: 'Error' }); }
});

// --- RUTAS CLIENTES FACTURA ---
const FacturaCliente = mongoose.model('FacturaCliente', new mongoose.Schema({ rut: { type: String, required: true, unique: true }, nombre: String, giro: String, direccion: String, comuna: String }), 'FacturaClientes');
app.get('/api/factura-clientes', async (req, res) => { try { const c = await FacturaCliente.find().sort({nombre:1}); res.json(c); } catch (e) { res.status(500).json({e:'err'}); }});
app.post('/api/factura-clientes', async (req, res) => { try { const n = new FacturaCliente(req.body); await n.save(); res.status(201).json(n); } catch (e) { if(e.code===11000) return res.status(409).json({e:'rut dup'}); res.status(500).json({e:'err'}); }});
app.put('/api/factura-clientes/:id', async (req, res) => { try { const u = await FacturaCliente.findByIdAndUpdate(req.params.id, req.body, {new:true}); res.json({data:u}); } catch (e) { res.status(500).json({e:'err'}); }});
app.delete('/api/factura-clientes/:id', async (req, res) => { try { await FacturaCliente.findByIdAndDelete(req.params.id); res.json({m:'ok'}); } catch (e) { res.status(500).json({e:'err'}); }});

// --- RUTAS HISTORIAL CIERRES ---
const HistorialCierre = mongoose.model('HistorialCierre', new mongoose.Schema({ fecha: String, branch: String, montoApertura: Number, efectivoEnCaja: Number, totalVentas: Number, totalGastos: Number, totalEsperado: Number, diferencia: Number, detallesVentas: Array, detallesGastos: Array, guardadoPor: String, guardadoEn: { type: Date, default: Date.now } }), 'HistorialCierres');
app.get('/api/historial-cierres', async (req, res) => { try { const h = await HistorialCierre.find().sort({fecha:-1}); res.json(h); } catch (e) { res.status(500).json({e:'err'}); }});
app.post('/api/historial-cierres', async (req, res) => { try { const n = new HistorialCierre({...req.body, guardadoEn: new Date()}); await n.save(); res.status(201).json(n); } catch (e) { res.status(500).json({e:'err'}); }});

// --- RUTAS TRACKED PRODUCTS ---
const TrackedProduct = mongoose.model('TrackedProduct', new mongoose.Schema({ productTitle: { type: String, unique: true } }), 'TrackedProducts');
app.get('/api/tracked-products', async (req, res) => { try { const p = await TrackedProduct.find().sort({productTitle:1}); res.json(p); } catch (e) { res.status(500).json({e:'err'}); }});
app.post('/api/tracked-products', async (req, res) => { try { const n = new TrackedProduct({productTitle: req.body.productTitle}); await n.save(); res.status(201).json(n); } catch (e) { res.status(500).json({e:'err'}); }});
app.delete('/api/tracked-products/:title', async (req, res) => { try { await TrackedProduct.findOneAndDelete({productTitle: decodeURIComponent(req.params.title)}); res.status(200).json({m:'ok'}); } catch (e) { res.status(500).json({e:'err'}); }});

app.listen(PORT, () => console.log(`Servidor corriendo en el puerto ${PORT}`));