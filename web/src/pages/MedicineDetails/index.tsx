import { useNavigate, useParams } from 'react-router-dom';
import { useMedicineDetail } from '../../hooks/useMedicines';
import { useLabFeedbacks } from '../../hooks/useLabTests';

export default function MedicineDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { medicine: detail, loading: detailLoading, error: detailError } = useMedicineDetail(id || null);
  const { feedbacks } = useLabFeedbacks();

  if (detailLoading) {
    return (
      <div className="max-w-4xl mx-auto p-10 min-h-screen flex items-center justify-center">
        <div className="text-sand-600 font-medium">Loading medicine details...</div>
      </div>
    );
  }

  if (detailError || !detail) {
    return (
      <div className="max-w-4xl mx-auto p-10 min-h-screen flex flex-col items-center justify-center gap-4">
        <div className="text-rose-600 font-medium">{detailError || 'Medicine not found.'}</div>
        <button
          onClick={() => navigate('/medicines')}
          className="rounded-md bg-olive-600 text-white px-6 py-2.5 font-bold shadow-sm hover:bg-olive-700 transition-colors"
        >
          Back to Medicine Guide
        </button>
      </div>
    );
  }

  const relevantFeedbacks = feedbacks.filter(fb => {
    if (!fb.relatedMedicines || !Array.isArray(fb.relatedMedicines)) return false;
    return fb.relatedMedicines.some((medName: string) => 
      (detail.brandNameAr && detail.brandNameAr.toLowerCase().includes(medName.toLowerCase())) || 
      (detail.brandNameEn && detail.brandNameEn.toLowerCase().includes(medName.toLowerCase())) || 
      (detail.activeIngredient && detail.activeIngredient.toLowerCase().includes(medName.toLowerCase()))
    );
  });

  return (
    <div className="max-w-4xl mx-auto p-6 md:p-10 space-y-8 pb-24">
      <button
        onClick={() => navigate('/medicines')}
        className="inline-flex items-center gap-2 text-sm font-bold text-sand-500 hover:text-sand-900 transition-colors"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
        Back to Guide
      </button>

      <div className="bg-surface-card border border-sand-200 rounded-lg shadow-sm p-8 md:p-10">
        <div className="flex flex-col md:flex-row gap-8 items-start">
          {detail.photoUrl && (
            <div className="w-full md:w-1/3 shrink-0">
              <div className="aspect-square rounded-md bg-white flex items-center justify-center p-4">
                <img 
                  src={detail.photoUrl as string} 
                  alt={detail.brandNameEn || 'Medicine'} 
                  className="w-full h-full object-contain mix-blend-multiply"
                />
              </div>
            </div>
          )}

          <div className="flex-1 space-y-6 w-full">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-sand-500 mb-1.5">Medicine Details</p>
              <h1 className="text-3xl font-black text-sand-900 leading-tight">
                {detail.brandNameEn || detail.brandNameAr} 
                {detail.brandNameEn && detail.brandNameAr && (
                  <span className="block mt-1 text-sand-500 font-semibold text-lg">({detail.brandNameAr})</span>
                )}
              </h1>
            </div>

            {detail.hasPdf && (
              <button
                type="button"
                onClick={() => {
                  const pdfUrl = detail.photoUrl ? detail.photoUrl.replace(/\/[^/]+$/, '/leaflet.pdf') : `/api/medicines/${detail.id}/pdf`;
                  window.open(pdfUrl, '_blank');
                }}
                className="w-full md:w-auto py-2.5 px-5 bg-olive-600 text-white rounded-md text-sm font-bold tracking-wide hover:bg-olive-700 transition-colors flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Open Treatment Leaflet (PDF)
              </button>
            )}

            {relevantFeedbacks.length > 0 && (
              <div className="border-l-4 border-amber-500 pl-4 py-1 text-amber-900">
                <h3 className="text-sm font-bold flex items-center gap-2 text-amber-700">
                  <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                  AI Lab Result Warning
                </h3>
                <div className="mt-1 text-sm leading-relaxed">
                  {relevantFeedbacks.map((fb, idx) => (
                    <p key={idx} className="mt-1">
                      <span className="font-semibold">{fb.condition}:</span> Based on your recent lab results, this medication may pose a risk. Please consult your doctor.
                    </p>
                  ))}
                </div>
              </div>
            )}

            {!detail.isSafe && detail.flags.length > 0 && (
              <div className="border-l-4 border-red-500 pl-4 py-1 text-red-800">
                <h3 className="text-sm font-bold flex items-center gap-2 text-red-700">
                  <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                  Needs Clinical Review
                </h3>
                <div className="mt-1 text-sm leading-relaxed">
                  {detail.flags.map((flag, index) => (
                    <p key={`${flag.condition}-${index}`} className="mt-1">
                      <span className="font-semibold">{flag.condition.replace('_', ' ')}:</span>{' '}
                      {flag.reasonEn}
                    </p>
                  ))}
                </div>
              </div>
            )}

            {detail.isSafe && (
              <div className="border-l-4 border-emerald-500 pl-4 py-1 text-emerald-800">
                <h3 className="text-sm font-bold flex items-center gap-2 text-emerald-700">
                  <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  Verified Safe
                </h3>
                <p className="mt-1 text-sm">
                  No contraindications found for your saved health conditions.
                </p>
              </div>
            )}
          </div>
        </div>

        <hr className="my-8 border-sand-200" />

        {/* Flat Specification Grid (No nested bordered containers) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-8 gap-y-6">
          {(detail.priceNew !== null || detail.priceOld !== null) && (
            <div className="pb-3 border-b border-sand-100">
              <h3 className="text-xs font-bold uppercase tracking-widest text-sand-400">Price (EGP)</h3>
              <div className="mt-1 flex items-baseline gap-2">
                {detail.priceNew !== null && (
                  <span className="text-xl font-black text-sand-900">{Number(detail.priceNew).toFixed(2)} EGP</span>
                )}
                {detail.priceOld !== null && detail.priceOld !== detail.priceNew && (
                  <span className="text-sm font-medium text-sand-400 line-through">{Number(detail.priceOld).toFixed(2)} EGP</span>
                )}
              </div>
            </div>
          )}

          <div className="pb-3 border-b border-sand-100">
            <h3 className="text-xs font-bold uppercase tracking-widest text-sand-400">Active Ingredient</h3>
            <p className="mt-1 text-sm font-bold text-sand-900 break-words">{detail.activeIngredient}</p>
          </div>

          <div className="pb-3 border-b border-sand-100">
            <h3 className="text-xs font-bold uppercase tracking-widest text-sand-400">Form</h3>
            <p className="mt-1 text-sm font-bold text-sand-900 break-words capitalize">{detail.form}</p>
          </div>

          {detail.strength && (
            <div className="pb-3 border-b border-sand-100">
              <h3 className="text-xs font-bold uppercase tracking-widest text-sand-400">Strength</h3>
              <p className="mt-1 text-sm font-bold text-sand-900 break-words">{detail.strength}</p>
            </div>
          )}

          <div className="pb-3 border-b border-sand-100">
            <h3 className="text-xs font-bold uppercase tracking-widest text-sand-400">Category</h3>
            <p className="mt-1 text-sm font-bold text-sand-900 break-words">{detail.category}</p>
          </div>

          {(detail.packSize || detail.packUnit) && (
            <div className="pb-3 border-b border-sand-100">
              <h3 className="text-xs font-bold uppercase tracking-widest text-sand-400">Pack Size</h3>
              <p className="mt-1 text-sm font-bold text-sand-900 break-words">
                {[detail.packSize && `${detail.packSize} units`, detail.packUnit].filter(Boolean).join(' · ')}
              </p>
            </div>
          )}

          {detail.origin && (
            <div className="pb-3 border-b border-sand-100">
              <h3 className="text-xs font-bold uppercase tracking-widest text-sand-400">Origin</h3>
              <p className="mt-1 text-sm font-bold text-sand-900 break-words capitalize">
                {detail.origin === 'imported' ? 'Imported' : 'Local'}
              </p>
            </div>
          )}

          {detail.manufacturer && (
            <div className="pb-3 border-b border-sand-100">
              <h3 className="text-xs font-bold uppercase tracking-widest text-sand-400">Manufacturer</h3>
              <p className="mt-1 text-sm font-bold text-sand-900 break-words">{detail.manufacturer}</p>
            </div>
          )}

          {detail.barcode && (
            <div className="pb-3 border-b border-sand-100">
              <h3 className="text-xs font-bold uppercase tracking-widest text-sand-400">Barcode (EAN)</h3>
              <p className="mt-1 text-sm font-mono font-bold text-sand-900 break-words">{detail.barcode}</p>
            </div>
          )}
        </div>

        <div className="mt-8">
          <h3 className="text-xs font-bold uppercase tracking-widest text-sand-400">Drug Classes</h3>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {detail.drugClasses.map((drugClass) => (
              <span key={drugClass} className="inline-flex items-center px-3 py-1 rounded text-xs font-bold bg-olive-50 text-olive-800">
                {drugClass}
              </span>
            ))}
          </div>
        </div>

        {detail.labelWarning && (
          <div className="mt-8 pt-6 border-t border-sand-200 space-y-4">
            <h3 className="text-base font-bold text-sand-900">FDA Label Warnings</h3>

            {detail.labelWarning.boxed_warning && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-widest text-rose-700">Boxed Warning</h4>
                <p className="mt-1 text-sm text-rose-800 leading-relaxed font-medium">{detail.labelWarning.boxed_warning}</p>
              </div>
            )}

            {detail.labelWarning.contraindications && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-widest text-rose-700">Contraindications</h4>
                <p className="mt-1 text-sm text-sand-700 leading-relaxed">{detail.labelWarning.contraindications}</p>
              </div>
            )}

            {detail.labelWarning.warnings && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-widest text-amber-700">Precautions &amp; Warnings</h4>
                <p className="mt-1 text-sm text-sand-700 leading-relaxed">{detail.labelWarning.warnings}</p>
              </div>
            )}
          </div>
        )}

        <div className="mt-8 pt-6 border-t border-sand-200">
          <p className="text-xs leading-relaxed text-sand-400 max-w-2xl font-medium">
            This information is sourced from OpenFDA and DrugBank and is intended for educational purposes only. It does not replace professional medical advice. Always consult your doctor before making changes to your medication.
          </p>
        </div>
      </div>
    </div>
  );
}
