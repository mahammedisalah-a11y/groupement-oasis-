import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, RefreshCw, X, AlertTriangle } from 'lucide-react';

interface BarcodeScannerProps {
  onScanSuccess: (decodedText: string) => void;
  onClose: () => void;
  lang: 'ar' | 'fr';
}

export default function BarcodeScanner({ onScanSuccess, onClose, lang }: BarcodeScannerProps) {
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [activeCameraId, setActiveCameraId] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const regionId = 'reader';

  // Play synthetic scanner beep via Web Audio API
  const playBeep = () => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1200, ctx.currentTime);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.12);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    } catch (e) {
      console.warn('Audio feedback failed:', e);
    }
  };

  useEffect(() => {
    // Check camera permissions and find devices
    Html5Qrcode.getCameras()
      .then((devices) => {
        if (devices && devices.length > 0) {
          setCameras(devices);
          // Prefer back camera for barcodes
          const backCam = devices.find(device => 
            device.label.toLowerCase().includes('back') || 
            device.label.toLowerCase().includes('rear') ||
            device.label.toLowerCase().includes('بيئة') ||
            device.label.toLowerCase().includes('خلفية')
          );
          setActiveCameraId(backCam ? backCam.id : devices[0].id);
        } else {
          setErrorMsg(lang === 'ar' ? 'لم يتم العثور على كاميرات.' : 'Aucune caméra trouvée.');
        }
      })
      .catch((err) => {
        console.error('Camera retrieval error:', err);
        setErrorMsg(
          lang === 'ar' 
            ? 'يرجى السماح بصلاحية الكاميرا في المتصفح.' 
            : 'Veuillez autoriser l\'accès à la caméra dans votre navigateur.'
        );
      });

    return () => {
      // Cleanup on unmount
      if (scannerRef.current && scannerRef.current.isScanning) {
        scannerRef.current.stop().catch(console.error);
      }
    };
  }, [lang]);

  useEffect(() => {
    if (!activeCameraId) return;

    // Start scanner with active camera
    const startScanner = async () => {
      try {
        if (scannerRef.current) {
          if (scannerRef.current.isScanning) {
            await scannerRef.current.stop();
          }
        } else {
          scannerRef.current = new Html5Qrcode(regionId);
        }

        setIsScanning(true);
        setErrorMsg(null);

        await scannerRef.current.start(
          activeCameraId,
          {
            fps: 15,
            qrbox: (width, height) => {
              // Barcode aspect ratio (wider, shorter)
              const size = Math.min(width, height);
              return {
                width: Math.floor(width * 0.8),
                height: Math.floor(height * 0.4)
              };
            },
            aspectRatio: 1.777778
          },
          (decodedText) => {
            playBeep();
            // Stop scanning and return result
            if (scannerRef.current) {
              scannerRef.current.stop().then(() => {
                setIsScanning(false);
                onScanSuccess(decodedText);
              }).catch((e) => {
                console.error('Stop error:', e);
                onScanSuccess(decodedText); // Callback anyway
              });
            } else {
              onScanSuccess(decodedText);
            }
          },
          (errorMessage) => {
            // Quiet fail during live scanning search
          }
        );
      } catch (err) {
        console.error('Error starting scanner:', err);
        setErrorMsg(
          lang === 'ar' 
            ? 'فشل بدء الكاميرا. قد تكون مستخدمة في تطبيق آخر.' 
            : 'Échec du démarrage de la caméra. Elle est peut-être utilisée par un autre processus.'
        );
        setIsScanning(false);
      }
    };

    startScanner();

    return () => {
      if (scannerRef.current && scannerRef.current.isScanning) {
        scannerRef.current.stop().catch(console.error);
      }
    };
  }, [activeCameraId, onScanSuccess, lang]);

  // Handle switching cameras
  const switchCamera = () => {
    if (cameras.length <= 1) return;
    const currentIndex = cameras.findIndex(c => c.id === activeCameraId);
    const nextIndex = (currentIndex + 1) % cameras.length;
    setActiveCameraId(cameras[nextIndex].id);
  };

  return (
    <div className="fixed inset-0 bg-black/85 flex flex-col items-center justify-center z-[9999] p-4 font-sans">
      <div className="bg-neutral-900 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-neutral-800">
        
        {/* Header */}
        <div className="p-4 border-b border-neutral-800 flex items-center justify-between bg-neutral-950 text-white">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-emerald-400 animate-pulse" />
            <span className="font-bold text-sm tracking-wide">
              {lang === 'ar' ? 'مسح رمز الباركود' : 'Scanner Code-barres'}
            </span>
          </div>
          <button 
            onClick={onClose} 
            className="p-1.5 hover:bg-neutral-800 rounded-lg text-neutral-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scanner Feed Container */}
        <div className="relative bg-black aspect-[4/3] flex items-center justify-center">
          <div id={regionId} className="w-full h-full object-cover"></div>
          
          {/* Scanning Reticle Frame */}
          {isScanning && (
            <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
              <div className="w-[80%] h-[40%] border-2 border-emerald-400 rounded-xl relative">
                {/* Horizontal scanning laser line */}
                <div className="absolute left-0 right-0 h-0.5 bg-emerald-400/80 animate-[bounce_2s_infinite] top-1/2 shadow-[0_0_8px_#34d399]"></div>
                {/* Corner Accents */}
                <div className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-emerald-400 -mt-0.5 -ml-0.5 rounded-tl-md"></div>
                <div className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-emerald-400 -mt-0.5 -mr-0.5 rounded-tr-md"></div>
                <div className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-emerald-400 -mb-0.5 -ml-0.5 rounded-bl-md"></div>
                <div className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-emerald-400 -mb-0.5 -mr-0.5 rounded-br-md"></div>
              </div>
              <p className="text-xs text-neutral-400 mt-4 tracking-wider animate-pulse bg-neutral-950/70 px-3 py-1 rounded-full">
                {lang === 'ar' ? 'ضع الرمز داخل الإطار للمسح تلقائياً' : 'Alignez le code-barres pour scanner'}
              </p>
            </div>
          )}

          {/* Fallback & Loading / Error States */}
          {errorMsg && (
            <div className="absolute inset-0 bg-neutral-950/90 flex flex-col items-center justify-center text-center p-6 text-neutral-300">
              <AlertTriangle className="w-10 h-10 text-amber-500 mb-2" />
              <p className="text-sm font-medium px-4 mb-4">{errorMsg}</p>
              <button
                onClick={onClose}
                className="px-4 py-2 bg-neutral-800 hover:bg-neutral-700 active:scale-95 text-white text-xs font-semibold rounded-lg transition-all"
              >
                {lang === 'ar' ? 'إدخال يدوي / إغلاق' : 'Entrer manuellement / Fermer'}
              </button>
            </div>
          )}
        </div>

        {/* Controls Footer */}
        <div className="p-4 bg-neutral-950 border-t border-neutral-800 flex items-center justify-between text-neutral-300">
          <div className="text-xs max-w-[200px] truncate text-neutral-500">
            {cameras.length > 0 && activeCameraId ? (
              <span>
                {cameras.find(c => c.id === activeCameraId)?.label || `Camera ${cameras.length}`}
              </span>
            ) : (
              <span>{lang === 'ar' ? 'البحث عن كاميرا...' : 'Recherche caméra...'}</span>
            )}
          </div>
          
          {cameras.length > 1 && (
            <button
              onClick={switchCamera}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-neutral-800 hover:bg-neutral-700 rounded-lg text-xs font-medium text-emerald-400 active:scale-95 transition-all"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'تغيير الكاميرا' : 'Changer'}</span>
            </button>
          )}
        </div>

      </div>
    </div>
  );
}
