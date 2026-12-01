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

  it('envía id_verificacion en resolve y diploma', () => {
    service.resolveQrToken('encrypted-id');
    expect(manager.post).toHaveBeenCalledWith('qr/resolve', { id_verificacion: 'encrypted-id' });
    service.getDiplomaPresentation('encrypted-id');
    expect(manager.post).toHaveBeenCalledWith('qr/diploma', { id_verificacion: 'encrypted-id' });
  });

  it('usa id_verificacion al recuperar archivos y mantiene Bearer en encabezado', async () => {
    const previous = window.localStorage.getItem('access_token');
    window.localStorage.setItem('access_token', 'test-bearer');
    const fetchSpy = spyOn(window, 'fetch').and.returnValue(Promise.resolve(new Response(JSON.stringify({
      Status: '200', res: { file: btoa('%PDF-test'), mime_type: 'application/pdf' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })));
    try {
      await service.getSecureDocumentFile('encrypted-id', 'https://firma.test/qr/file');
      const init = fetchSpy.calls.mostRecent().args[1]!;
      expect(JSON.parse(init.body as string)).toEqual({ id_verificacion: 'encrypted-id' });
      expect((init.headers as Record<string, string>)['Authorization']).toBe('Bearer test-bearer');
    } finally {
      if (previous === null) window.localStorage.removeItem('access_token');
      else window.localStorage.setItem('access_token', previous);
    }
  });
});
