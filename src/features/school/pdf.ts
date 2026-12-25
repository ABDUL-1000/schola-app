import * as Print from 'expo-print'
import * as Sharing from 'expo-sharing'
import type { IdCard, ReportCard, Slot } from './api'
import { idCardVerifyUrl } from './api'
import { qrSvg } from './qr'
import { reportLang, reportText } from './report-lang'

/**
 * Report cards and ID cards as PDFs, made on the phone from simple HTML (no extra
 * libraries): the share sheet then saves them to Files or sends them on WhatsApp/email.
 */

const esc = (v: unknown) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
const img = (url: string | null | undefined, style: string) => (url ? `<img src="${esc(url)}" style="${style}" />` : '')

/** Make the PDF and open the share sheet. Returns false if sharing isn't available. */
export async function sharePdf(html: string, title: string) {
  // Arabic names, remarks and subjects read right to left (each paragraph and cell follows its first letter).
  const bidi = 'p,li,td,th,h1,h2,h3,h4,h5,h6,div,span{unicode-bidi:plaintext}'
  if (!html.includes(bidi)) html = html.includes('<style>') ? html.replace('<style>', `<style>${bidi}`) : html.replace('<head>', `<head><style>${bidi}</style>`)
  const { uri } = await Print.printToFileAsync({ html, base64: false })
  if (!(await Sharing.isAvailableAsync())) {
    await Print.printAsync({ uri })
    return false
  }
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: title, UTI: 'com.adobe.pdf' })
  return true
}

// ── Report card ─────────────────────────────────────────────
const SCORE: Record<Slot, 'ca1Score' | 'ca2Score' | 'ca3Score' | 'assignmentScore' | 'examTotal'> = { ca1: 'ca1Score', ca2: 'ca2Score', ca3: 'ca3Score', assignment: 'assignmentScore', exam: 'examTotal' }

/** The report card PDF, in the school's language (like the web report card). */
export function reportCardHtml(r: ReportCard) {
  const s = r.reportSheet
  const tx = reportText(reportLang(r))
  const { L } = tx
  const place = [r.school.address, r.school.city, r.school.state].filter(Boolean).join(', ')
  const contact = [r.school.phone, r.school.email].filter(Boolean).join(' · ')
  const cols = r.reportColumns
  const rows = r.subjects
    .map(
      (sub) => `<tr>
        <td class="l">${esc(sub.subjectName)}</td>
        ${cols.map((c) => `<td>${esc(sub[SCORE[c.slot]])}</td>`).join('')}
        <td><b>${esc(sub.totalScore)}</b></td>
        <td><b>${esc(sub.grade)}</b></td>
        <td>${esc(tx.position(sub.subjectPositionFormatted) ?? '')}</td>
        <td class="l small">${esc(sub.teacherRemark ? L(sub.teacherRemark) : '')}</td>
      </tr>`,
    )
    .join('')
  return `<!doctype html><html dir="${tx.dir}" lang="${tx.lang}"><head><meta charset="utf-8" />
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, Roboto, Helvetica, Arial, 'Noto Naskh Arabic', 'Noto Sans Arabic', sans-serif; color: #1d1d1f; margin: 24px; font-size: 12px; }
    .head { display: flex; align-items: center; gap: 14px; border-bottom: 2px solid #0B5CAB; padding-bottom: 10px; }
    .head h1 { margin: 0; font-size: 20px; color: #0B5CAB; }
    .muted { color: #6b7280; }
    .title { text-align: center; margin: 12px 0; font-size: 14px; font-weight: 700; letter-spacing: 1px; }
    .info { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 4px 16px; margin-bottom: 12px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid #d1d5db; padding: 5px 4px; text-align: center; }
    th { background: #E7F0FA; font-size: 11px; }
    td.l, th.l { text-align: start; }
    .small { font-size: 10px; }
    .sum { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin: 12px 0; }
    .box { border: 1px solid #d1d5db; border-radius: 6px; padding: 8px; }
    .box b { display: block; font-size: 15px; margin-top: 2px; }
    .remark { margin-top: 8px; }
  </style></head><body>
  <div class="head">
    ${img(r.school.logo, 'width:64px;height:64px;object-fit:contain')}
    <div style="flex:1">
      <h1>${esc(r.school.schoolName)}</h1>
      ${place ? `<div class="muted">${esc(place)}</div>` : ''}
      ${contact ? `<div class="muted">${esc(contact)}</div>` : ''}
    </div>
    ${img(r.student.profileImage, 'width:64px;height:64px;object-fit:cover;border-radius:6px')}
  </div>
  <div class="title">${L('REPORT CARD')} · ${esc(L(r.term.name)).toUpperCase()} · ${esc(r.term.sessionName)}</div>
  <div class="info">
    <div><span class="muted">${L('Name')}:</span> <b>${esc(r.student.fullname)}</b></div>
    <div><span class="muted">${L('Class')}:</span> <b>${esc(r.student.className)}</b></div>
    <div><span class="muted">${L('Reg. no')}:</span> <b>${esc(r.student.regNumber ?? '–')}</b></div>
    <div><span class="muted">${L('Gender')}:</span> ${esc(r.student.gender ? L(r.student.gender) : '–')}</div>
    <div><span class="muted">${L('Attendance')}:</span> ${esc(tx.of(s.timesPresent ?? '–', s.timesSchoolOpened ?? '–'))}</div>
    <div><span class="muted">${L('Class size')}:</span> ${s.totalStudentsInClass ?? '–'}</div>
  </div>
  <table>
    <thead><tr>
      <th class="l">${L('Subject')}</th>
      ${cols.map((c) => `<th>${esc(L(c.name))}<br/><span class="small muted">${c.maxScore}</span></th>`).join('')}
      <th>${L('Total')}</th><th>${L('Grade')}</th><th>${L('Pos.')}</th><th class="l">${L('Remark')}</th>
    </tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <div class="sum">
    <div class="box"><span class="muted">${L('Total score')}</span><b>${esc(s.totalScoreObtained)} / ${esc(s.totalScoreObtainable)}</b></div>
    <div class="box"><span class="muted">${L('Average')}</span><b>${esc(s.overallPercentage)}%</b></div>
    <div class="box"><span class="muted">${L('Grade')}</span><b>${esc(s.overallGrade ?? '–')}</b></div>
    <div class="box"><span class="muted">${L('Position')}</span><b>${esc(tx.position(s.classPositionFormatted) ?? '–')}</b></div>
  </div>
  ${s.formTeacherRemark ? `<div class="remark"><b>${L('Form teacher')}:</b> ${esc(L(s.formTeacherRemark))}</div>` : ''}
  ${s.principalRemark ? `<div class="remark"><b>${L('Principal')}:</b> ${esc(L(s.principalRemark))}</div>` : ''}
  ${s.nextTermBegins ? `<div class="remark"><b>${L('Next term begins')}:</b> ${esc(tx.date(new Date(s.nextTermBegins)))}</div>` : ''}
  <p class="muted small" style="margin-top:20px">${L('Downloaded from the Schola app.')}</p>
  </body></html>`
}

// ── ID card (front and back, credit-card size) ──────────────
export function idCardHtml(c: IdCard) {
  const p = c.person
  const primary = c.template?.primaryColor || '#0B5CAB'
  const accent = c.template?.accentColor || '#F5A623'
  const until = c.template?.validUntil || c.session?.endDate
  const row = (label: string, v: string | null | undefined) => (v ? `<div class="row"><span>${esc(label)}</span><b>${esc(v)}</b></div>` : '')
  return `<!doctype html><html><head><meta charset="utf-8" />
  <style>
    body { font-family: -apple-system, Roboto, Helvetica, Arial, 'Noto Naskh Arabic', 'Noto Sans Arabic', sans-serif; margin: 24px; color: #1d1d1f; }
    .card { width: 86mm; height: 54mm; border-radius: 4mm; overflow: hidden; border: 1px solid #d1d5db; margin-bottom: 8mm; position: relative; }
    .top { background: ${esc(primary)}; color: #fff; padding: 2.5mm 3mm; display: flex; align-items: center; gap: 2mm; }
    .top b { font-size: 3.4mm; line-height: 1.1; }
    .top small { display: block; font-size: 2.3mm; opacity: .85; }
    .body { display: flex; gap: 3mm; padding: 2.5mm 3mm; }
    .photo { width: 20mm; height: 24mm; border-radius: 2mm; object-fit: cover; background: #eee; border: 0.6mm solid ${esc(accent)}; }
    .name { font-size: 3.6mm; font-weight: 700; margin-bottom: 1mm; }
    .row { font-size: 2.5mm; display: flex; gap: 1.5mm; }
    .row span { color: #6b7280; min-width: 13mm; }
    .bar { position: absolute; bottom: 0; left: 0; right: 0; height: 2.5mm; background: ${esc(accent)}; }
    .back { padding: 4mm; font-size: 2.6mm; }
    .back p { margin: 0 0 1.5mm; }
  </style></head><body>
  <div class="card">
    <div class="top">${img(c.school.logo, 'width:9mm;height:9mm;object-fit:contain;background:#fff;border-radius:1.5mm')}<div><b>${esc(c.school.schoolName)}</b><small>${esc(c.template?.studentTitle || 'STUDENT ID CARD')}</small></div></div>
    <div class="body">
      ${p.photo ? `<img class="photo" src="${esc(p.photo)}" />` : '<div class="photo"></div>'}
      <div>
        <div class="name">${esc(p.fullname)}</div>
        ${row('ID no.', p.idNumber)}
        ${row('Class', p.className)}
        ${row('Dept.', p.department)}
        ${row('Gender', p.gender)}
        ${row('Blood', p.bloodGroup)}
        ${row('Valid till', until ? new Date(until).toDateString() : null)}
      </div>
    </div>
    <div class="bar"></div>
  </div>
  <div class="card">
    <div class="back">
      <p><b>${esc(c.template?.returnNote || `This card is the property of ${c.school.schoolName}. If found, please return it to the school.`)}</b></p>
      ${c.school.address ? `<p>${esc([c.school.address, c.school.city, c.school.state].filter(Boolean).join(', '))}</p>` : ''}
      ${c.school.phone ? `<p>Tel: ${esc(c.school.phone)}</p>` : ''}
      ${p.emergencyName || p.emergencyPhone ? `<p>In an emergency: ${esc([p.emergencyName, p.emergencyPhone].filter(Boolean).join(' · '))}</p>` : ''}
      ${c.template?.motto ? `<p><i>${esc(c.template.motto)}</i></p>` : ''}
    </div>
    ${idCardVerifyUrl(c) ? `<div style="position:absolute;right:4mm;bottom:5mm;text-align:center;font-size:2mm;font-weight:700;color:#374151">${qrSvg(idCardVerifyUrl(c)!, '16mm')}<div>SCAN TO VERIFY</div></div>` : ''}
    <div class="bar"></div>
  </div>
  </body></html>`
}
