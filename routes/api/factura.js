const express = require('express');
const router = express.Router();
const generarDTE = require('../../services/generardte');

router.post('/generar', async (req, res) => {
  try {
    const venta = req.body;
    const dteXML = await generarDTE(venta);
    res.status(200).json({ success: true, dteXML });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Error al generar DTE' });
  }
});

module.exports = router;
