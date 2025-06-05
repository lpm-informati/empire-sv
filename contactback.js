const express = require("express");
const nodemailer = require("nodemailer");
const cors = require("cors");
require("dotenv").config();

const app = express();
app.use(express.json());
app.use(cors());

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: "tuemail@gmail.com", // Reemplázalo con un correo genérico
    pass: "tupassword" // Usa una contraseña de aplicación si es Gmail
  }
});

app.post("/send-email", async (req, res) => {
  const { name, email, message, cart } = req.body;

  const cartItems = cart.map(item => `${item.title} - ${item.quantity} unidades`).join("\n");
  const mailOptions = {
    from: email,
    to: "informati.mpl@@gmail.com", // Reemplázalo con el correo donde quieres recibir los mensajes
    subject: `Nuevo mensaje de ${name}`,
    text: `Mensaje: ${message}\n\nCarrito:\n${cartItems}`
  };

  try {
    await transporter.sendMail(mailOptions);
    res.status(200).json({ success: true, message: "Correo enviado con éxito" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Error al enviar el correo" });
  }
});

app.listen(5000, () => console.log("Servidor corriendo en http://localhost:5000"));
