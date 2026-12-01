import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { TranslateModule } from '@ngx-translate/core';
import { of, ReplaySubject } from 'rxjs';
import Swal from 'sweetalert2';

import { VerificarComponent } from './verificar.component';
import { VerificacionFirmaService } from '../../services/VerificacionFirmaService';
import { PopUpManager } from '../../managers/popUpManager';

const image = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aDQ0AAAAASUVORK5CYII=';

describe('VerificarComponent: diploma verificado', () => {
  let component: VerificarComponent;
  let fixture: ComponentFixture<VerificarComponent>;
  let api: jasmine.SpyObj<VerificacionFirmaService>;
  let popup: jasmine.SpyObj<PopUpManager>;
  let queryParams: ReplaySubject<ReturnType<typeof convertToParamMap>>;

  beforeEach(async () => {
    queryParams = new ReplaySubject(1);
    queryParams.next(convertToParamMap({ token: 'test-token' }));
    api = jasmine.createSpyObj('VerificacionFirmaService', ['resolveQrToken', 'getDiplomaPresentation', 'buildSecureDocumentFileUrl', 'getSecureDocumentFile']);
    popup = jasmine.createSpyObj('PopUpManager', ['showErrorAlert']);
    api.resolveQrToken.and.returnValue(of({ Status: '200', res: { id_verificacion: 'test-token', firma_id: 'test-firma', repositorio_documental: 'diplomas' } }));
    api.getDiplomaPresentation.and.returnValue(of({ Status: '200', res: { verificado: true, nombre_estudiante: 'Estudiante de prueba', titulo_otorgado: 'Ingeniería Electrónica', imagen_pixelada: image } }));
    spyOn(Swal, 'fire').and.returnValue(Promise.resolve({} as any));
    spyOn(Swal, 'close');
    await TestBed.configureTestingModule({
      imports: [VerificarComponent, NoopAnimationsModule, TranslateModule.forRoot()],
      providers: [
        { provide: VerificacionFirmaService, useValue: api },
        { provide: PopUpManager, useValue: popup },
        { provide: ActivatedRoute, useValue: { queryParamMap: queryParams } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(VerificarComponent);
    component = fixture.componentInstance;
  });

  it('muestra nombre y título sobre imagen pixelada sin solicitar PDF', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('.diploma-name')?.textContent).toContain('Estudiante de prueba');
    expect(element.querySelector('.diploma-degree')?.textContent).toContain('Ingeniería Electrónica');
    expect(element.querySelector('img.diploma-background')?.getAttribute('src')).toBe('data:image/png;base64,' + image);
    expect(element.querySelector('iframe')).toBeNull();
    expect(api.getSecureDocumentFile).not.toHaveBeenCalled();
    expect(api.getDiplomaPresentation).toHaveBeenCalledWith('test-token');
  });

  it('no muestra éxito cuando servidor no confirma verificación', async () => {
    api.getDiplomaPresentation.and.returnValue(of({ Status: '200', res: { verificado: false } }));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(component.diplomaPresentation).toBeUndefined();
    expect(fixture.nativeElement.querySelector('.diploma-confirmation')).toBeNull();
    expect(popup.showErrorAlert).toHaveBeenCalled();
    expect(api.getSecureDocumentFile).not.toHaveBeenCalled();
  });
  it('mantiene visor PDF para documentos ajenos a diplomas', async () => {
    api.resolveQrToken.and.returnValue(of({ Status: '200', res: { id_verificacion: 'test-token', firma_id: 'legacy', file_path: '/qr/file' } }));
    api.buildSecureDocumentFileUrl.and.returnValue('https://firma.test/qr/file');
    api.getSecureDocumentFile.and.returnValue(Promise.resolve({ blob: new Blob(['%PDF-test'], { type: 'application/pdf' }), filename: 'documento.pdf', mimeType: 'application/pdf' }));
    fixture.detectChanges();
    await fixture.whenStable();
    component.prefersExternalPdfViewer = false;
    fixture.detectChanges();
    expect(api.getDiplomaPresentation).not.toHaveBeenCalled();
    expect(api.getSecureDocumentFile).toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('iframe')).not.toBeNull();
  });

  it('acepta enlaces nuevos con id_verificacion y conserva enlaces QR antiguos', async () => {
    queryParams.next(convertToParamMap({ id_verificacion: 'test-token' }));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(api.resolveQrToken).toHaveBeenCalledWith('test-token');
    expect(api.getDiplomaPresentation).toHaveBeenCalledWith('test-token');
    expect(fixture.nativeElement.querySelector('.diploma-confirmation')).not.toBeNull();
  });

});
