import { Injectable } from "@angular/core";
import { RequestManager } from "../managers/requestManager";

@Injectable({
    providedIn: 'root'
})
export class VerificacionFirmaService {

    constructor(private readonly requestManager: RequestManager) {
        this.requestManager.setPath('FIRMA_ELECTRONICA_SERVICE');
    }

    getOne(firmaId: string, base64Output: string, pdfURL: string) {
        this.requestManager.setPath('FIRMA_ELECTRONICA_SERVICE');
        return this.requestManager.post('verificar_firma', [{
            firma: firmaId, pdf_base64: base64Output, urlFileUp: pdfURL,
        }]);
    }

    getUrlFile(base64: any, minetype: any) {
        return new Promise((resolve, reject) => {
            const url = `data:${minetype};base64,${base64}`;
            fetch(url)
                .then(res => res.blob())
                .then(blob => {
                    const file = new File([blob], 'File name', { type: minetype });
                    const urlF = URL.createObjectURL(file);
                    resolve(urlF);
                });
        });
    }

    post(endpoint: string, element: any) {
        this.requestManager.setPath('FIRMA_ELECTRONICA_SERVICE');
        return this.requestManager.post(endpoint, element);
    }

    resolveQrToken(verificationId: string) {
        this.requestManager.setPath('FIRMA_ELECTRONICA_SERVICE');
        return this.requestManager.post('qr', { id_verificacion: verificationId });
    }

    decodeDocumentFile(documentData: any) {
        if (!documentData?.file || documentData.encoding !== 'base64') {
            throw new Error('invalid_file_payload');
        }
        const binary = atob(documentData.file.replace(/\s/g, ''));
        const buffer = new ArrayBuffer(binary.length);
        const view = new Uint8Array(buffer);
        for (let i = 0; i < binary.length; i++) {
            view[i] = binary.charCodeAt(i);
        }
        return {
            blob: new Blob([view], { type: documentData.mime_type || 'application/pdf' }),
            filename: documentData.filename || 'documento.pdf',
            mimeType: documentData.mime_type || 'application/pdf',
        };
    }
}
