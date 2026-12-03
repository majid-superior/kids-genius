import { useEffect, useState } from "react";
import {
  ArrowDownTrayIcon,
  ArrowTopRightOnSquareIcon,
  CheckCircleIcon,
  ClipboardDocumentIcon,
  DevicePhoneMobileIcon,
  InformationCircleIcon,
  ShareIcon,
} from "@heroicons/react/24/solid";
import ModalDialog from "../Modal/ModalDialog";
import {
  buildEventShareCaption,
  buildFacebookEventShareTargetUrl,
  buildFacebookSharerUrl,
  getEventShareImageUrl,
  isLocalApiEnvironment,
} from "../../utils/eventUtils";

const EventFacebookShareModal = ({
  open,
  onClose,
  event,
  shareCode = "",
  onFacebookOpened,
}) => {
  const [caption, setCaption] = useState("");
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [fbOpenedBanner, setFbOpenedBanner] = useState(false);
  const [downloadingImage, setDownloadingImage] = useState(false);
  const [nativeSharing, setNativeSharing] = useState(false);
  const [statusError, setStatusError] = useState("");

  const isLocal = isLocalApiEnvironment();
  const shareUrl = event
    ? buildFacebookEventShareTargetUrl(
        event.slug,
        shareCode,
        event.shareImageVersion
      )
    : "";
  const imageUrl =
    event && event.hasShareImage
      ? getEventShareImageUrl(event.slug, event.shareImageVersion)
      : "";

  useEffect(() => {
    if (!open || !event) return;
    setCaption(
      buildEventShareCaption({
        title: event.title,
        description: event.description,
        shareUrl,
        shareCode,
        reward1st: event.reward1st,
        reward2nd: event.reward2nd,
        reward3rd: event.reward3rd,
        categoryName: event.category?.name || "",
      })
    );
    setCopiedCaption(false);
    setFbOpenedBanner(false);
    setStatusError("");
  }, [open, event, shareUrl, shareCode]);

  if (!event) return null;

  const copyCaptionToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(caption);
      setCopiedCaption(true);
      setTimeout(() => setCopiedCaption(false), 3000);
      return true;
    } catch {
      return false;
    }
  };

  const handleCopyAndOpenFacebook = async () => {
    setStatusError("");
    await copyCaptionToClipboard();

    const fbUrl = buildFacebookSharerUrl({
      slug: event.slug,
      title: event.title,
      description: event.description,
      shareCode,
      reward1st: event.reward1st,
      reward2nd: event.reward2nd,
      reward3rd: event.reward3rd,
      categoryName: event.category?.name || "",
      shareImageVersion: event.shareImageVersion,
      customQuote: caption,
    });

    window.open(fbUrl, "_blank", "noopener,noreferrer,width=680,height=640");
    setFbOpenedBanner(true);
    onFacebookOpened?.();
  };

  const handleDownloadPicture = async () => {
    if (!imageUrl) return;
    setDownloadingImage(true);
    setStatusError("");
    try {
      const response = await fetch(imageUrl);
      if (!response.ok) throw new Error("Could not download event picture.");
      const blob = await response.blob();
      const ext = (blob.type.split("/")[1] || "jpg").replace("jpeg", "jpg");
      const fileName =
        event.shareImageName || `${event.slug || "kids-genius-event"}.${ext}`;
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
    } catch (err) {
      setStatusError(err.message || "Could not download the event picture.");
    } finally {
      setDownloadingImage(false);
    }
  };

  const canNativeShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";

  const handleNativeShareWithImage = async () => {
    if (!canNativeShare) return;
    setNativeSharing(true);
    setStatusError("");
    try {
      const sharePayload = {
        title: `${event.title} — Kids Genius`,
        text: caption,
        url: shareUrl,
      };

      if (imageUrl && typeof navigator.canShare === "function") {
        try {
          const res = await fetch(imageUrl);
          if (res.ok) {
            const blob = await res.blob();
            const ext = (blob.type.split("/")[1] || "jpg").replace("jpeg", "jpg");
            const file = new File(
              [blob],
              event.shareImageName || `${event.slug}.${ext}`,
              { type: blob.type || "image/jpeg" }
            );
            if (navigator.canShare({ files: [file] })) {
              sharePayload.files = [file];
            }
          }
        } catch {
          // Fall back to sharing text + URL without file attachment
        }
      }

      await navigator.share(sharePayload);
      onFacebookOpened?.();
    } catch (err) {
      if (err?.name !== "AbortError") {
        setStatusError("Native share could not be opened on this device.");
      }
    } finally {
      setNativeSharing(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Share Event on Facebook"
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-4">
        {/* Full Event Picture Preview (uncropped) */}
        {imageUrl && (
          <div className="rounded-xl overflow-hidden border-2 border-blue-200 bg-slate-50 shadow-xs">
            <div className="bg-slate-100 flex items-center justify-center">
              <img
                src={imageUrl}
                alt={event.title}
                className="w-full h-auto max-h-60 object-contain mx-auto block"
              />
            </div>
            <div className="px-3 py-2 bg-white border-t border-blue-100 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700">
                  Event Share Picture
                </p>
                <p className="font-display text-xs sm:text-sm font-black text-slate-900 truncate">
                  {event.title}
                </p>
              </div>
              <button
                type="button"
                disabled={downloadingImage}
                onClick={handleDownloadPicture}
                className="kg-btn-soft min-h-8 px-3 py-1 text-xs shrink-0"
              >
                <ArrowDownTrayIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {downloadingImage ? "Downloading..." : "Download Picture"}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Pre-filled Post Text & Hashtags */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="fb-share-caption-textarea"
              className="text-xs sm:text-sm font-extrabold text-slate-800"
            >
              Ready-to-Post Text, Website Link &amp; Hashtags
            </label>
            <button
              type="button"
              onClick={copyCaptionToClipboard}
              className="inline-flex items-center gap-1 text-xs font-extrabold text-indigo-700 hover:text-indigo-950 cursor-pointer"
            >
              <ClipboardDocumentIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copiedCaption ? "Copied!" : "Copy Text"}</span>
            </button>
          </div>
          <textarea
            id="fb-share-caption-textarea"
            rows={7}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            className="form-control w-full rounded-xl border-2 border-indigo-200 bg-[#F8FAFF] focus:bg-white px-3 py-2 text-xs sm:text-sm text-slate-800 leading-relaxed"
          />
          <p className="text-[11px] text-slate-500">
            Facebook restricts websites from auto-typing into your post box, so
            clicking the button below <strong>automatically copies this full caption</strong>{" "}
            — just press <strong>Ctrl+V</strong> (or Paste) inside Facebook!
          </p>
        </div>

        {isLocal && (
          <div className="rounded-xl bg-amber-50 border-2 border-amber-200 p-3 text-xs text-amber-950 flex items-start gap-2">
            <InformationCircleIcon
              className="h-4 w-4 text-amber-600 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="leading-relaxed">
              <strong>Localhost Preview Mode:</strong> Facebook cannot fetch
              images from <code>localhost:5000</code>. Once deployed to your
              live HTTPS server, Facebook automatically loads your uploaded
              event picture via Open Graph. For local testing, click{" "}
              <strong>Download Picture</strong> above or paste the copied
              caption directly into Facebook.
            </p>
          </div>
        )}

        {fbOpenedBanner && (
          <div
            role="status"
            className="rounded-xl bg-emerald-50 border-2 border-emerald-300 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-emerald-900 flex items-start gap-2"
          >
            <CheckCircleIcon
              className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>
              Caption, link &amp; #tags copied to clipboard! In the Facebook
              popup, press <strong>Ctrl+V</strong> (or tap Paste) to include
              your full post text, then click <strong>Post</strong>.
            </span>
          </div>
        )}

        {statusError && (
          <div
            role="alert"
            className="rounded-xl bg-rose-50 border-2 border-rose-300 px-3 py-2 text-xs font-bold text-rose-800"
          >
            {statusError}
          </div>
        )}

        {/* Primary & Secondary Actions */}
        <div className="flex flex-col sm:flex-row gap-2 pt-1">
          <button
            type="button"
            onClick={handleCopyAndOpenFacebook}
            className="flex-1 inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-display font-extrabold text-sm shadow-sm cursor-pointer transition"
          >
            <ShareIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Copy Caption &amp; Open Facebook</span>
            <ArrowTopRightOnSquareIcon
              className="h-4 w-4 shrink-0"
              aria-hidden="true"
            />
          </button>

          {canNativeShare && (
            <button
              type="button"
              disabled={nativeSharing}
              onClick={handleNativeShareWithImage}
              className="kg-btn-cta min-h-11 px-4 py-2.5 text-xs sm:text-sm shrink-0"
            >
              <DevicePhoneMobileIcon
                className="h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>
                {nativeSharing ? "Sharing..." : "Share with Picture"}
              </span>
            </button>
          )}
        </div>
      </div>
    </ModalDialog>
  );
};

export default EventFacebookShareModal;
