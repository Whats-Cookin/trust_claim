import VideoRecorder from '../components/VideoRecorder'

const MAX_SECONDS = 60

interface VideoBoxProps {
  uploadHeaders: Record<string, string>
  onUploaded: (url: string) => void
  onUploading?: (uploading: boolean) => void
  onClose?: () => void
}

/** The app's own recorder, open on the camera, with a way back. Once a video is uploaded, YourVideo shows it. */
const VideoBox = ({ uploadHeaders, onUploaded, onUploading, onClose }: VideoBoxProps) => (
  <div className='recorder'>
    <VideoRecorder
      hideHeading
      noPaper
      fromFile
      openCameraOnMount
      maxDuration={MAX_SECONDS}
      uploadHeaders={uploadHeaders}
      onVideoUploaded={onUploaded}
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
