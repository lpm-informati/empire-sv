const { create } = require('xmlbuilder2');

module.exports = function generarDTE(venta) {
  const {
    folio,
    fecha,
    cliente,
    productos,
    totales,
    caso // ej: "1062-1"
  } = venta;

  const doc = create({ version: '1.0', encoding: 'ISO-8859-1' })
    .ele('DTE')
      .ele('Documento')
        .ele('Encabezado')
          .ele('IdDoc')
            .ele('TipoDTE').txt('33').up()
            .ele('Folio').txt(folio).up()
            .ele('FchEmis').txt(fecha).up()
          .up()
          .ele('Emisor')
            .ele('RUTEmisor').txt('XXXXXXXX-X').up()
            .ele('RznSoc').txt('Nombre Empresa').up()
            .ele('GiroEmis').txt('Giro').up()
            .ele('DirOrigen').txt('Dirección').up()
            .ele('CmnaOrigen').txt('Comuna').up()
          .up()
          .ele('Receptor')
            .ele('RUTRecep').txt(cliente.rut).up()
            .ele('RznSocRecep').txt(cliente.nombre).up()
            .ele('GiroRecep').txt(cliente.giro).up()
            .ele('DirRecep').txt(cliente.direccion).up()
            .ele('CmnaRecep').txt(cliente.comuna).up()
          .up()
          .ele('Totales')
            .ele('MntNeto').txt(totales.neto).up()
            .ele('IVA').txt(totales.iva).up()
            .ele('MntTotal').txt(totales.total).up()
          .up()
        .up()
        .ele('Detalle');

  productos.forEach((prod, idx) => {
    doc.ele('Detalle')
      .ele('NroLinDet').txt(idx + 1).up()
      .ele('NmbItem').txt(prod.nombre).up()
      .ele('QtyItem').txt(prod.cantidad).up()
      .ele('PrcItem').txt(prod.precio).up()
      .ele('MontoItem').txt(prod.monto).up()
      .up();
  });

  doc.ele('Referencia')
      .ele('NroLinRef').txt('1').up()
      .ele('TpoDocRef').txt('SET').up()
      .ele('RazonRef').txt(`CASO ${caso}`).up();

  return doc.end({ prettyPrint: true });
};
