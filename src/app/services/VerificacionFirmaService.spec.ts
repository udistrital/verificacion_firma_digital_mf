import { of } from 'rxjs';
import { VerificacionFirmaService } from './VerificacionFirmaService';
import { RequestManager } from '../managers/requestManager';

describe('VerificacionFirmaService: contrato QR', () => {
  let service: VerificacionFirmaService;
  let manager: jasmine.SpyObj<RequestManager>;

  beforeEach(() => {
    manager = jasmine.createSpyObj('RequestManager', ['setPath', 'post']);
    manager.post.and.returnValue(of({}));
    service = new VerificacionFirmaService(manager);
  });

  it('consulta QR una sola vez con id_verificacion', () => {
    service.resolveQrToken('encrypted-id');
    expect(manager.post).toHaveBeenCalledOnceWith('qr', { id_verificacion: 'encrypted-id' });
  });

  it('convierte archivo recibido sin otra petición HTTP', async () => {
    const fetchSpy = spyOn(window, 'fetch');
    const result = service.decodeDocumentFile({
      file: btoa('%PDF-test'), encoding: 'base64', mime_type: 'application/pdf', filename: 'doc.pdf',
    });
    expect(await result.blob.text()).toBe('%PDF-test');
    expect(result.filename).toBe('doc.pdf');
    expect(manager.post).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('rechaza respuesta sin archivo o codificación válida', () => {
    expect(() => service.decodeDocumentFile({ encoding: 'base64' })).toThrowError('invalid_file_payload');
    expect(() => service.decodeDocumentFile({ file: 'invalid', encoding: 'binary' })).toThrowError('invalid_file_payload');
  });
});
