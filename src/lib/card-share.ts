// A single URL in the caption lets messaging apps keep the link with the photo.
// Some share implementations accept the URL only as a separate field.
export function cardShareData(
  file: File,
  ratesUrl: string,
  canShare: (data: ShareData) => boolean,
) {
  const files = [file]
  if (!canShare({ files })) return null
  const caption = { files, text: ratesUrl }
  if (canShare(caption)) return caption
  const link = { files, url: ratesUrl }
  return canShare(link) ? link : null
}
