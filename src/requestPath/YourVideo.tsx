/** The signer's uploaded video, before it is signed or added. */
const YourVideo = ({ src, onRemove }: { src: string; onRemove?: () => void }) => (
  <div className='recorder'>
    <div className='pic playing'>
      {/* Safari on a phone shows a black box until it is told which moment to show. */}
      <video src={`${src}#t=0.001`} controls playsInline aria-label='Your video' />
    </div>
    {onRemove && (
      <button type='button' className='as-link' onClick={onRemove}>
        Remove the video
      </button>
    )}
  </div>
)

export default YourVideo
