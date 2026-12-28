import VideoRecorder from '../components/VideoRecorder'

const MAX_SECONDS = 60

interface VideoBoxProps {
  uploadHeaders: Record<string, string>
  onUploaded: (url: string) => void
  onRemoved?: () => void
  onUploading?: (uploading: boolean) => void
  onClose?: () => void
}

/** The app's own recorder, open on the camera, with a way back. */
const VideoBox = ({ uploadHeaders, onUploaded, onRemoved, onUploading, onClose }: VideoBoxProps) => (
  <div className='recorder'>
    <VideoRecorder
      hideHeading
      noPaper
      fromFile
      openCameraOnMount
      maxDuration={MAX_SECONDS}
      uploadHeaders={uploadHeaders}
      onVideoUploaded={onUploaded}
      onVideoRemoved={onRemoved}
      onPendingChange={onUploading}
    />
    {onClose && (
      <button type='button' className='as-link' onClick={onClose}>
        No video
      </button>
    )}
  </div>
)

export default VideoBox
