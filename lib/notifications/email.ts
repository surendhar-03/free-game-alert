import { Resend } from 'resend'
import type { FreeGame } from '@/types'

const resend = new Resend(process.env.RESEND_API_KEY)

export async function sendEmailNotification(email: string, games: FreeGame[]) {
  const gameList = games
    .map(
      (g) =>
        `<li><strong>${g.title}</strong> (${g.platform}) — free until ${new Date(g.free_end).toLocaleDateString()} <a href="${g.store_url}">Claim →</a></li>`
    )
    .join('')

  await resend.emails.send({
    from: process.env.EMAIL_FROM!,
    to: email,
    subject: `🎮 ${games.length} new free game${games.length > 1 ? 's' : ''} available!`,
    html: `
      <h2>Free games right now</h2>
      <ul>${gameList}</ul>
      <p style="color:#888;font-size:12px;">
        You're receiving this because you subscribed to FreeGameAlert.
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/settings">Manage preferences</a>
      </p>
    `,
  })
}
