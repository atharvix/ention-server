'use strict';

const PDFDocument = require('pdfkit');

class InvoiceService {
    /**
     * Streams a PDF invoice for the given order.
     * @param {Object} order - Mongoose Order document
     * @param {Function} dataCallback - called with each Buffer chunk
     * @param {Function} endCallback - called when PDF stream ends
     */
    static generateInvoice(order, dataCallback, endCallback) {
        const doc = new PDFDocument({ margin: 50, size: 'A4' });

        doc.on('data', dataCallback);
        doc.on('end', endCallback);

        // -- HEADER --
        doc
            .fontSize(18)
            .font('Helvetica-Bold')
            .text('ENTION COMPUTING DEVICE', { align: 'center' });

        doc
            .fontSize(10)
            .font('Helvetica')
            .text('Tax Invoice / Bill of Supply', { align: 'center' })
            .moveDown(0.5);

        doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#cccccc').stroke().moveDown(1);

        // -- ORDER META --
        const col1 = 50;
        const col2 = 300;
        const metaY = doc.y;

        doc.font('Helvetica-Bold').fontSize(10).text('Invoice Details', col1, metaY);
        doc.font('Helvetica').fontSize(9);
        doc.text('Order Number : ' + order.orderNumber, col1, metaY + 16);
        doc.text('Invoice Date : ' + new Date(order.createdAt).toLocaleDateString('en-IN'), col1, metaY + 30);
        if (order.payment && order.payment.transactionId) {
            doc.text('Transaction ID : ' + order.payment.transactionId, col1, metaY + 44);
        }

        doc.font('Helvetica-Bold').fontSize(10).text('Bill To', col2, metaY);
        doc.font('Helvetica').fontSize(9);
        const addr = order.shippingAddress;
        doc.text(addr.firstName + ' ' + addr.lastName, col2, metaY + 16);
        doc.text(addr.addressLine1, col2, metaY + 30);
        if (addr.addressLine2) doc.text(addr.addressLine2, col2, metaY + 44);
        const addrOffset = addr.addressLine2 ? 72 : 58;
        doc.text(addr.city + ', ' + addr.state + ' - ' + addr.zipCode, col2, metaY + (addrOffset - 14));
        doc.text('Phone: ' + addr.phone, col2, metaY + addrOffset);

        doc.moveDown(6);

        // -- LINE ITEMS TABLE --
        const tableTop = doc.y + 10;
        const colX = [50, 310, 360, 470];
        const colWidths = [260, 50, 110, 75];

        doc.rect(50, tableTop, 495, 18).fillColor('#f0f0f0').fill();

        doc.fillColor('#000000').font('Helvetica-Bold').fontSize(9);
        doc.text('Description', colX[0], tableTop + 4, { width: colWidths[0] });
        doc.text('Qty', colX[1], tableTop + 4, { width: colWidths[1], align: 'center' });
        doc.text('Unit Price', colX[2], tableTop + 4, { width: colWidths[2], align: 'right' });
        doc.text('Amount', colX[3], tableTop + 4, { width: colWidths[3], align: 'right' });

        // Product row
        const rowY = tableTop + 22;
        const product = order.product;
        const description =
            product.name + ' (' + product.model + ')\n' +
            'RAM: ' + product.configuration.ram + ' | SSD: ' + product.configuration.ssd + '\n' +
            'Warranty: ' + product.configuration.warranty;

        const inrPrice = 'INR ' + product.price.toFixed(2);

        doc.font('Helvetica').fontSize(9);
        doc.text(description, colX[0], rowY, { width: colWidths[0] });
        doc.text('1', colX[1], rowY, { width: colWidths[1], align: 'center' });
        doc.text(inrPrice, colX[2], rowY, { width: colWidths[2], align: 'right' });
        doc.text(inrPrice, colX[3], rowY, { width: colWidths[3], align: 'right' });

        const afterRow = rowY + 50;
        doc.moveTo(50, afterRow).lineTo(545, afterRow).strokeColor('#cccccc').stroke();

        // -- TOTALS --
        const total = product.price;
        const baseAmount = total / 1.18;  // GST inclusive @ 18%
        const cgst = baseAmount * 0.09;
        const sgst = baseAmount * 0.09;

        const sumX = 360;
        const amtX = 470;
        let sumY = afterRow + 10;

        const fmtINR = (n) => 'INR ' + n.toFixed(2);

        doc.font('Helvetica').fontSize(9);
        doc.text('Taxable Amount (excl. GST)', sumX, sumY, { width: 110 });
        doc.text(fmtINR(baseAmount), amtX, sumY, { width: 75, align: 'right' });

        sumY += 14;
        doc.text('CGST @ 9%', sumX, sumY, { width: 110 });
        doc.text(fmtINR(cgst), amtX, sumY, { width: 75, align: 'right' });

        sumY += 14;
        doc.text('SGST @ 9%', sumX, sumY, { width: 110 });
        doc.text(fmtINR(sgst), amtX, sumY, { width: 75, align: 'right' });

        sumY += 16;
        doc.rect(355, sumY - 2, 190, 18).fillColor('#f0f0f0').fill();
        doc.fillColor('#000000').font('Helvetica-Bold').fontSize(9);
        doc.text('Total Paid', sumX, sumY + 2, { width: 110 });
        doc.text(fmtINR(total), amtX, sumY + 2, { width: 75, align: 'right' });

        // -- FOOTER --
        doc.moveDown(6);
        doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#cccccc').stroke().moveDown(0.5);
        doc.font('Helvetica').fontSize(8).fillColor('#888888');
        doc.text(
            'This is a computer generated invoice and does not require a physical signature.',
            { align: 'center' }
        );
        doc.text('For support, contact: support@ention.in  |  www.ention.in', { align: 'center' });

        doc.end();
    }
}

module.exports = InvoiceService;
