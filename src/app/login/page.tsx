import { isPublicPreview } from '@/lib/server/validation'
import { privateSignIn, usernameEmail } from '@/lib/server/auth'
import Auth from '@/components/broker/Auth'
export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Admin sign in',
  robots: { index: false, follow: false },
}
export default function Login() {
  return (
    <Auth
      preview={isPublicPreview()}
      allowUsername={!!usernameEmail()}
      allowRecovery={!privateSignIn()}
    />
  )
}
