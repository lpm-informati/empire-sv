require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const xlsx = require('xlsx');
const nodemailer = require("nodemailer");
const facturaRoutes = require('./routes/api/factura');



const app = express();
const PORT = process.env.PORT || 5000;

const authRoutes = require('./routes/api/auth');

const now = new Date();
const formattedDate = `${String(now.getDate()).padStart(2, '0')}-${String(now.getMonth() + 1).padStart(2, '0')}-${now.getFullYear()}`;

//const cors = require('cors');

app.use(cors({
  origin: ['http://localhost:3000', 'https://tu-frontend-en-produccion.com'], // agrega aquí tus dominios permitidos
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true
}));


// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
//app.use(cors());
app.use('/api/auth', require('./routes/api/auth'));
app.use('/api/factura', facturaRoutes);


// Conexión a MongoDB Atlas
mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => console.log("Conectado a MongoDB Atlas"))
  .catch(err => console.error("Error de conexión:", err));


//modelo de Producto
const Producto = mongoose.model('Producto', new mongoose.Schema({
    title: String,
    cost: String,
    champa_unidad: Number,
    champa_mayor: Number,
    vinculo_unidad: Number,
    vinculo_mayor: Number,
    pagina_unidad: Number,
    pagina_mayor: Number,
    description: String,
    category: String,
    champa_stock: Number,
    vinculo_stock: Number,
    img: String
}),'POSprTest');

Producto.find().then(data => console.log(data)).catch(err => console.error(err));

// Ruta para obtener todos los productos
app.get('/POSprTest', async (req, res) => {
    try {
        const productos = await Producto.find();
        res.json(productos);
    } catch (error) {
        res.status(500).json({ error: 'Error al obtener productosssssssssssssssssssssssssss' });
    }
});

//modelo gasto
const gastoSchema = new mongoose.Schema({
  nombre: String,
  descripcion: String,
  total: Number,
  year: Number,
  month: Number,
  day: Number,
  branch: String
});

const Gasto = mongoose.model('Gasto', gastoSchema, 'Gastos');

app.post('/api/gastos', async (req, res) => {
  try {
    const nuevo = new Gasto(req.body);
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



//modelo de venta
const Sale = mongoose.model('Sale', new mongoose.Schema({
    items: Array,
    total: Number,
    paymentMethod: String,
    year: Number,
    month: Number,
    day: Number,
    time: String,
    user: String,
    branch: String,
    date: String

  }));
  

  app.post('/api/sales', async (req, res) => {
    try {
      const { items, total, paymentMethod, user, branch, isCotizacion } = req.body;
      console.log('Venta recibida:', req.body);
      
      const now = new Date();
      const newSale = new Sale({
        items,
        total,
        paymentMethod,
        year: now.getFullYear(),
        month: now.getMonth() + 1, // los meses en JS van de 0 a 11
        day: now.getDate(),
        time: now.toTimeString().split(' ')[0], // hh:mm:ss
        user,
        branch, 
        date: formattedDate
      });
  
      await newSale.save();
      res.status(201).json({ message: 'Venta registrada con éxito' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Error al guardar la venta' });
    }
  });

  app.get('/api/sales', async (req, res) => {
  try {
    const ventas = await Sale.find();
    res.json(ventas);
  } catch (err) {
    console.error('Error al obtener ventas:', err);
    res.status(500).json({ error: 'Error al obtener ventas' });
  }
});

// Eliminar una venta por ID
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
    const ventaActualizada = await Venta.findByIdAndUpdate(id, updates, { new: true });
    res.json(ventaActualizada);
  } catch (err) {
    console.error('Error al actualizar venta:', err);
    res.status(500).send('Error al actualizar venta');
  }
});


  
app.put('/POSprTest/:id', async (req, res) => {
  try {
    const updated = await Producto.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Error al actualizar el producto' });
  }
});



const Cotizacion = mongoose.model('Cotizacion', new mongoose.Schema({
  items: Array,
  total: Number,
  paymentMethod: String,
  user: String,
  date: { type: Date, default: Date.now }
}));

app.post('/api/cotizaciones', async (req, res) => {
  try {
    const nuevaCotizacion = new Cotizacion(req.body);
    await nuevaCotizacion.save();
    res.status(201).json({ message: 'Cotización registrada' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al guardar la cotización' });
  }
});

// Ruta DELETE para eliminar un producto por ID
app.delete('/POSprTest/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await Producto.findByIdAndDelete(id);
    res.status(200).json({ message: 'Producto eliminado correctamente' });
  } catch (error) {
    console.error('Error al eliminar producto:', error);
    res.status(500).json({ error: 'Error al eliminar el producto' });
  }
});

// ✅ Ruta para agregar un nuevo producto
app.post('/POSprTest', async (req, res) => {
  try {
    const nuevoProducto = new Producto(req.body);
    const guardado = await nuevoProducto.save();
    res.status(201).json(guardado);
  } catch (error) {
    console.error('Error al agregar producto:', error);
    res.status(500).json({ error: 'Error al agregar producto' });
  }
});


/*
// Definir el modelo de Producto
const Productopage = mongoose.model('Productopage', new mongoose.Schema({
    title: String,
    cost: String,
    description: String,
    preciomayor: Number,
    preciounidad: Number,
    vinculo_preciounidad: Number,
    champa_preciounidad: Number,
    image: String
}), 'PRODUCTOS'); // Cambia 'productos' si tu colección se llama diferente

// Ruta para obtener todos los productos
app.get('/productos', async (req, res) => {  // Asegúrate de que esta ruta sea '/productos'
    try {
        const productospage = await Productopage.find();
        res.json(productospage);  // Responde con los productos de la colección 'productos'
    } catch (error) {
        res.status(500).json({ error: 'Error al obtener productos' });
    }
});
*/


// Ruta para enviar correo
app.post("/send-email", async (req, res) => {
  const { name, email, message, cart } = req.body;

  // Construir tabla HTML para el carrito
  const cartTable = `
      <table border="1" cellspacing="0" cellpadding="5" style="border-collapse: collapse; width: 100%;">
          <thead>
              <tr>
                  <th>Producto</th>
                  <th>Cantidad</th>
                  <th>Precio Unitario</th>
                  <th>Total</th>
              </tr>
          </thead>
          <tbody>
              ${cart.map(item => `
                  <tr>
                      <td>${item.title}</td>
                      <td>${item.quantity}</td>
                      <td>$${item.preciounidad}</td>
                      <td>$${item.preciounidad * item.quantity}</td>
                  </tr>
              `).join('')}
          </tbody>
      </table>
  `;

  const mailOptions = {
      from: process.env.EMAIL_USER,
      to: process.env.RECEIVER_EMAIL,
      subject: `Nuevo mensaje de ${name}`,
      text: `Mensaje: ${message}\n\nCarrito:\n${cart.map(item => `${item.title} - ${item.quantity} unidades`).join("\n")}`,
      html: `
          <p><strong>Nombre:</strong> ${name}</p>
          <p><strong>Email:</strong> ${email}</p>
          <p><strong>Mensaje:</strong> ${message}</p>
          <h3>Carrito de Compras</h3>
          ${cartTable}
      `
  };

  const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS
      }
  });

  try {
      await transporter.sendMail(mailOptions);
      res.status(200).json({ success: true, message: "Correo enviado con éxito" });
  } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: "Error al enviar el correo" });
  }
});

// Iniciar el servidor
app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
