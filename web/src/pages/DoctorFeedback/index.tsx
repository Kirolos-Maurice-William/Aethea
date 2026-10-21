import { useEffect, useState } from 'react';
import { medicalApi } from '../../services/medicalApi';
import { FeatureHeader } from '../../components/FeatureHeader';

interface FeedbackReview {
  id: string;
  rating: number;
  comments?: string;
  createdAt: string;
}

export default function DoctorFeedback() {
  const [averageRating, setAverageRating] = useState<number>(0);
  const [totalReviews, setTotalReviews] = useState<number>(0);
  const [feedbacks, setFeedbacks] = useState<FeedbackReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadReviews() {
      try {
        setLoading(true);
        const data = await medicalApi.fetchDoctorReviews();
        setAverageRating(data.averageRating);
        setTotalReviews(data.totalReviews);
        setFeedbacks(data.feedbacks);
        setError(null);
      } catch (err) {
        console.error('Failed to load reviews:', err);
        setError('Could not retrieve patient feedback.');
      } finally {
        setLoading(false);
      }
    }

    void loadReviews();
  }, []);

  const renderStars = (ratingValue: number) => (
    <div className="flex gap-1 items-center">
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.round(ratingValue);
        return (
          <svg
            key={star}
            className={`h-3.5 w-3.5 ${
              filled ? 'text-sand-800 fill-current' : 'text-sand-300'
            }`}
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M11.48 3.499c.15-.353.64-.353.79 0l2.3 4.658 5.14.747c.39.056.545.534.263.812l-3.72 3.627 1.01 5.14c.077.393-.34.697-.69.51l-4.593-2.414-4.593 2.414c-.35.187-.768-.117-.69-.51l1.01-5.14-3.72-3.627c-.282-.278-.127-.756.263-.812l5.14-.747 2.3-4.658z"
            />
          </svg>
        );
      })}
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-10 py-8 sm:py-12 space-y-12">
      <FeatureHeader
        eyebrow="Patient Experience"
        title="Reviews & Satisfaction"
        subtitle="Anonymized patient feedback released in shuffled batches to preserve privacy."
      />

      {error && (
        <div className="px-4 py-3 bg-sand-200/60 rounded-lg text-sm text-sand-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-16 text-sm text-sand-500">Loading patient reviews...</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Left Column: Open Hairline Rating Summary */}
          <div className="lg:col-span-4 border-t border-sand-200 pt-6 space-y-4">
            <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-sand-500">
              Overall Satisfaction
            </p>
            <div className="flex items-baseline gap-3">
              <span className="font-serif text-6xl font-normal text-sand-900 tracking-tight">
                {averageRating > 0 ? averageRating.toFixed(1) : 'New'}
              </span>
              <span className="text-sm text-sand-500">out of 5.0</span>
            </div>
            {renderStars(averageRating)}
            <p className="text-xs text-sand-500 leading-relaxed pt-1">
              Compiled from {totalReviews} verified post-consultation patient survey
              {totalReviews === 1 ? '' : 's'}.
            </p>
          </div>

          {/* Right Column: Hairline Review List */}
          <div className="lg:col-span-8">
            <div className="pb-4 border-b border-sand-200 flex items-baseline justify-between">
              <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-sand-500">
                Released Feedback ({feedbacks.length})
              </p>
              <span className="text-xs text-sand-500">Anonymized Batch</span>
            </div>

            {feedbacks.length === 0 ? (
              <div className="py-12 border-b border-sand-200/80 space-y-2">
                <h3 className="font-serif text-2xl font-normal text-sand-900">
                  No reviews released yet
                </h3>
                <p className="text-sm text-sand-600 max-w-md">
                  Reviews unlock automatically in anonymized batches once at least 3 post-visit surveys are completed.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-sand-200/80 border-b border-sand-200/80">
                {feedbacks.map((review) => {
                  const reviewDate = new Date(review.createdAt).toLocaleDateString(
                    'en-US',
                    {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    }
                  );

                  return (
                    <div key={review.id} className="py-6 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          {renderStars(review.rating)}
                          <span className="font-serif text-lg text-sand-900">
                            {review.rating.toFixed(1)}
                          </span>
                        </div>
                        <span className="text-xs text-sand-400">{reviewDate}</span>
                      </div>

                      <p className="text-sm text-sand-800 leading-relaxed">
                        {review.comments ||
                          'Consultation completed with no additional written remarks.'}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
