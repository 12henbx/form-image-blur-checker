import { useState, useCallback, type ChangeEvent } from 'react';
import { detectBlur, type BlurResult } from './blurDetection';
import { sendSubmission } from './emailService';
import './index.css';

interface ImageField {
  file: File | null;
  preview: string;
  blurResult: BlurResult | null;
  checking: boolean;
}

const INITIAL_IMAGE: ImageField = {
  file: null,
  preview: '',
  blurResult: null,
  checking: false,
};

const FIELDS = [
  { key: 'kartuKeluarga' as const, label: 'Kartu Keluarga', icon: '🏠' },
  { key: 'ktp' as const, label: 'Kartu Tanda Penduduk (KTP)', icon: '🪪' },
  { key: 'sim' as const, label: 'Surat Izin Mengemudi (SIM)', icon: '🚗' },
];

type ImageKey = (typeof FIELDS)[number]['key'];

function App() {
  const [name, setName] = useState('');
  const [images, setImages] = useState<Record<ImageKey, ImageField>>({
    kartuKeluarga: { ...INITIAL_IMAGE },
    ktp: { ...INITIAL_IMAGE },
    sim: { ...INITIAL_IMAGE },
  });
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleImageChange = useCallback(async (key: ImageKey, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const preview = URL.createObjectURL(file);

    // Set checking state
    setImages((prev) => ({
      ...prev,
      [key]: { file, preview, blurResult: null, checking: true },
    }));

    // Run blur detection
    try {
      const blurResult = await detectBlur(file);
      setImages((prev) => ({
        ...prev,
        [key]: { ...prev[key], blurResult, checking: false },
      }));
    } catch {
      setImages((prev) => ({
        ...prev,
        [key]: { ...prev[key], blurResult: { isBlurry: false, score: 0 }, checking: false },
      }));
    }
  }, []);

  const allImagesValid = FIELDS.every((f) => {
    const img = images[f.key];
    return img.file && img.blurResult && !img.blurResult.isBlurry && !img.checking;
  });

  const isFormValid = name.trim().length > 0 && allImagesValid;

  const handleSubmit = async () => {
    if (!isFormValid || submitting) return;
    setSubmitting(true);
    setMessage(null);

    try {
      await sendSubmission({
        name: name.trim(),
        kartuKeluarga: images.kartuKeluarga.file!,
        ktp: images.ktp.file!,
        sim: images.sim.file!,
      });
      setMessage({ type: 'success', text: '✅ Data berhasil dikirim! Terima kasih.' });
      // Reset form
      setName('');
      setImages({
        kartuKeluarga: { ...INITIAL_IMAGE },
        ktp: { ...INITIAL_IMAGE },
        sim: { ...INITIAL_IMAGE },
      });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Gagal mengirim data. Silakan coba lagi.';
      setMessage({ type: 'error', text: `❌ ${errMsg}` });
    } finally {
      setSubmitting(false);
    }
  };

  const renderUploadField = (key: ImageKey, label: string, icon: string) => {
    const img = images[key];
    const statusClass = img.checking
      ? 'is-checking'
      : img.blurResult
        ? img.blurResult.isBlurry
          ? 'is-blurry'
          : 'is-clear'
        : '';

    return (
      <div className="form-group" key={key}>
        <label className="form-label">{label}</label>
        <div className={`upload-zone ${img.file ? 'has-file' : ''} ${statusClass}`}>
          <input
            type="file"
            accept="image/*"
            id={`upload-${key}`}
            onChange={(e) => handleImageChange(key, e)}
          />

          {!img.file ? (
            <>
              <div className="upload-icon">{icon}</div>
              <div className="upload-text">Klik atau seret gambar ke sini</div>
              <div className="upload-hint">JPG, PNG, WEBP • Pastikan gambar yang jelas</div>
            </>
          ) : (
            <div className="preview-container">
              <img src={img.preview} alt={label} className="preview-thumb" />
              <div className="preview-info">
                <div className="preview-filename">{img.file.name}</div>
                {img.checking ? (
                  <div className="preview-status checking checking-pulse">
                    ⏳ Memeriksa kualitas...
                  </div>
                ) : img.blurResult ? (
                  img.blurResult.isBlurry ? (
                    <div className="preview-status blurry">
                      ❌ Gambar terlalu buram (skor: {img.blurResult.score})
                    </div>
                  ) : (
                    <div className="preview-status clear">
                      ✅ Gambar jelas (skor: {img.blurResult.score})
                    </div>
                  )
                ) : null}
                <div className="preview-change">Klik untuk mengganti</div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Unggah Dokumen</h1>
        <p>Lengkapi data dan unggah dokumen Anda di bawah ini</p>
      </div>

      <div className="form-card">
        {/* Name Input */}
        <div className="form-group">
          <label className="form-label" htmlFor="input-name">
            Nama Lengkap
          </label>
          <input
            type="text"
            id="input-name"
            className="text-input"
            placeholder="Masukkan nama lengkap Anda"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        {/* Image Upload Fields */}
        {FIELDS.map((f) => renderUploadField(f.key, f.label, f.icon))}

        {/* Submit */}
        <button
          className={`submit-btn ${submitting ? 'loading' : ''}`}
          disabled={!isFormValid || submitting}
          onClick={handleSubmit}
          id="submit-btn"
        >
          {submitting ? (
            <>
              <span className="spinner" />
              Mengirim...
            </>
          ) : (
            'Kirim Data'
          )}
        </button>

        {/* Status Message */}
        {message && (
          <div className={`form-message ${message.type}`}>{message.text}</div>
        )}
      </div>
    </div>
  );
}

export default App;
