const limit = 4 * 1024 * 1024

export async function preparePhoto(file: File) {
  const heic = /^image\/hei[cf]$/i.test(file.type) || /\.hei[cf]$/i.test(file.name)
  if (!heic && file.size <= limit) return file
  if (!heic && !/^image\/(jpeg|png|webp)$/.test(file.type))
    throw new Error('Choose a JPEG, PNG or WebP photo.')

  const photo = new Image()
  const canvas = document.createElement('canvas')
  const source = URL.createObjectURL(file)
  try {
    photo.src = source
    await photo.decode()
    const scale = Math.min(1, 2200 / Math.max(photo.naturalWidth, photo.naturalHeight))
    canvas.width = Math.max(1, Math.round(photo.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(photo.naturalHeight * scale))
    const context = canvas.getContext('2d')
    if (context) {
      context.fillStyle = '#fff'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(photo, 0, 0, canvas.width, canvas.height)
      for (const quality of [0.9, 0.74]) {
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, 'image/jpeg', quality),
        )
        if (blob && blob.size <= limit)
          return new File([blob], file.name.replace(/\.[^.]*$/, '') + '.jpg', {
            type: 'image/jpeg',
          })
      }
    }
  } catch {
    // Native HEIC decoding is device dependent. Offer a usable alternative below.
  } finally {
    URL.revokeObjectURL(source)
    canvas.width = canvas.height = 0
  }
  throw new Error('Could not resize this photo. Choose a JPEG or PNG under 4 MB.')
}
