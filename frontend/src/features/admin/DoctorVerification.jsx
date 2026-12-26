import { useEffect, useState } from "react";
import { CheckCircle2, XCircle, FileText } from "lucide-react";
import toast from "react-hot-toast";
import Card from "../../components/common/Card";
import Button from "../../components/common/Button";
import adminApi from "../../api/adminApi";

const DoctorVerification = () => {
  const [pendingDoctors, setPendingDoctors] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectReason, setRejectReason] = useState("");

  const fetchPending = async () => {
    setIsLoading(true);
    try {
      const { data } = await adminApi.listPendingDoctors();
      setPendingDoctors(data.data.doctors || []);
    } catch (err) {
      toast.error("Failed to load pending doctors");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPending();
  }, []);

  const handleVerify = async (id) => {
    setProcessingId(id);

    try {
      await adminApi.verifyDoctor(id);

      setPendingDoctors((prev) =>
        prev.filter((doctor) => doctor._id !== id)
      );

      toast.success("Doctor verified successfully");
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Verification failed"
      );
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (id) => {
    if (!rejectReason.trim()) {
      toast.error("Please enter a rejection reason");
      return;
    }

    setProcessingId(id);

    try {
      await adminApi.rejectDoctor(id, rejectReason);

      setPendingDoctors((prev) =>
        prev.filter((doctor) => doctor._id !== id)
      );

      toast.success("Application rejected");

      setRejectingId(null);
      setRejectReason("");
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Rejection failed"
      );
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">
          Doctor Verification
        </h1>

        <p className="text-neutral-500 mt-1">
          Review doctor applications before approving them.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="h-32 rounded-xl bg-neutral-100 animate-pulse"
            />
          ))}
        </div>
      ) : pendingDoctors.length === 0 ? (
        <Card className="text-center py-12">
          <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-3" />

          <h2 className="font-semibold text-neutral-900">
            All caught up!
          </h2>

          <p className="text-sm text-neutral-500">
            No pending doctor verifications.
          </p>
        </Card>
      ) : (
        pendingDoctors.map((doc) => (
          <Card key={doc._id}>
            <div className="flex justify-between items-start mb-4">
              <div>
                <h2 className="font-semibold text-lg">
                  Dr. {doc.name}
                </h2>

                <p className="text-sm text-neutral-500">
                  {doc.email}
                </p>

                <p className="text-sm text-neutral-600 mt-1">
                  {doc.specialization}
                </p>

                <p className="text-sm text-neutral-600">
                  License No: {doc.licenseNumber}
                </p>

                <p className="text-xs text-neutral-400 mt-1">
                  Applied on{" "}
                  {new Date(doc.createdAt).toLocaleDateString()}
                </p>
              </div>
            </div>

            {/* Verification Documents */}
            {doc.verificationDocuments?.length > 0 && (
              <div className="mb-4">
                <p className="text-sm font-medium mb-2">
                  Verification Documents
                </p>

                <div className="flex flex-wrap gap-2">
                  {doc.verificationDocuments.map((vDoc, index) => (
                    <a
                      key={index}
                      href={vDoc.url || vDoc}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 rounded-lg bg-neutral-100 hover:bg-neutral-200 px-3 py-2 text-sm"
                    >
                      <FileText className="w-4 h-4" />
                      Document {index + 1}
                    </a>
                  ))}
                </div>
              </div>
            )}

            {rejectingId === doc._id ? (
              <div className="border-t pt-4 space-y-3">
                <input
                  type="text"
                  placeholder="Enter rejection reason..."
                  value={rejectReason}
                  onChange={(e) =>
                    setRejectReason(e.target.value)
                  }
                  className="w-full border rounded-lg px-3 py-2"
                />

                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => handleReject(doc._id)}
                    isLoading={processingId === doc._id}
                  >
                    Confirm Reject
                  </Button>

                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setRejectingId(null);
                      setRejectReason("");
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div className="border-t pt-4 flex gap-2">
                <Button
                  size="sm"
                  icon={CheckCircle2}
                  onClick={() => handleVerify(doc._id)}
                  isLoading={processingId === doc._id}
                >
                  Verify
                </Button>

                <Button
                  size="sm"
                  variant="outline"
                  icon={XCircle}
                  onClick={() => setRejectingId(doc._id)}
                >
                  Reject
                </Button>
              </div>
            )}
          </Card>
        ))
      )}
    </div>
  );
};

export default DoctorVerification;