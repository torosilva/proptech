export const generateReceipt = (record: any) => {
    // Basic HTML receipt generator
    const receiptWindow = window.open('', '_blank');
    if (!receiptWindow) {
        alert('Please allow popups to generate receipts');
        return;
    }

    const html = `
    <!DOCTYPE html>
    <html>
    <head>
        <title>Recibo - ${record.description}</title>
        <style>
            body { font-family: 'Helvetica', sans-serif; padding: 40px; color: #333; }
            .header { text-align: center; margin-bottom: 40px; border-bottom: 2px solid #eee; padding-bottom: 20px; }
            .logo { font-size: 24px; font-weight: bold; color: #2563eb; }
            .details { margin-bottom: 30px; }
            .row { display: flex; justify-content: space-between; margin-bottom: 10px; border-bottom: 1px dashed #eee; padding-bottom: 5px; }
            .label { font-weight: bold; color: #666; }
            .value { font-weight: 500; }
            .total { font-size: 20px; font-weight: bold; margin-top: 20px; text-align: right; }
            .footer { margin-top: 50px; text-align: center; font-size: 12px; color: #999; }
            .status { display: inline-block; padding: 5px 10px; border-radius: 4px; font-size: 12px; font-weight: bold; }
            .paid { background: #dcfce7; color: #166534; }
            .pending { background: #fef9c3; color: #854d0e; }
        </style>
    </head>
    <body>
        <div class="header">
            <div class="logo">PropManager AI</div>
            <p>Comprobante de Operación</p>
            <p style="font-size: 12px; color: #888;">Folio: ${record.id.substring(0, 8).toUpperCase()}</p>
        </div>

        <div class="details">
            <div class="row">
                <span class="label">Edificio:</span>
                <span class="value">${record.building_name || 'N/A'}</span>
            </div>
            <div class="row">
                <span class="label">Inquilino:</span>
                <span class="value">${record.tenant_name || 'N/A'}</span>
            </div>
            <div class="row">
                <span class="label">Unidad:</span>
                <span class="value">${record.unit_number || record.unitId}</span>
            </div>
            <div class="row">
                <span class="label">Concepto:</span>
                <span class="value">${record.description}</span>
            </div>
            <div class="row">
                <span class="label">Fecha Emisión:</span>
                <span class="value">${new Date(record.date).toLocaleDateString()}</span>
            </div>
             <div class="row">
                <span class="label">Estado:</span>
                <span class="value status ${record.status === 'PAID' ? 'paid' : 'pending'}">${record.status === 'PAID' ? 'PAGADO' : 'PENDIENTE'}</span>
            </div>
        </div>

        <div class="total">
            Total: $${record.amount.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN
        </div>

        <div class="footer">
            <p>Este documento es un comprobante interno de la plataforma PropManager AI.</p>
            <p>Generado el ${new Date().toLocaleString()}</p>
        </div>
        <script>
            window.print();
        </script>
    </body>
    </html>
    `;

    receiptWindow.document.write(html);
    receiptWindow.document.close();
};
