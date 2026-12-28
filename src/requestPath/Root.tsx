import { StrictMode } from 'react'
import RequestPath from './RequestPath'

const Root = () => (
  <StrictMode>
    <RequestPath page={window.__REQUEST_PAGE__!} />
  </StrictMode>
)
export default Root
