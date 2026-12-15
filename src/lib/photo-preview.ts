// Only generate a bounded set of renditions for a published photo. The
// full-size URL stays unchanged for downloads, sharing and the lightbox.
export const thumbnailWidths = ['48', '64', '96', '128', '256', '384'] as const
export const coverWidths = ['480', '640', '750', '828', '1080', '1200', '1440'] as const
export const previewWidths = [...thumbnailWidths, ...coverWidths] as const
export type PreviewWidth = (typeof previewWidths)[number]
