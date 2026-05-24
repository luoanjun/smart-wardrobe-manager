import sharp from 'sharp'

export async function compressImage(inputPath: string, outputPath: string): Promise<void> {
  await sharp(inputPath)
    .resize(800, 800, { fit: 'cover' })
    .jpeg({ quality: 80 })
    .toFile(outputPath)
}
