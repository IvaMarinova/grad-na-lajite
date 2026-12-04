import { GenericHeading } from '@/components/Generic'
import { Media, PDFBlock } from '@/payload-types'
import React from 'react'

export const PDFBlockComponent: React.FC<PDFBlock> = (props) => {
  const { pdfFile, button } = props

  const pdf = pdfFile as Media

  return (
    <section className="w-full pt-[80px] md:pt-[150px] bg-purpleBackground">
      {/* Главното заглавие на страницата с правилата (досега страницата нямаше H1). */}
      <div className="w-full flex flex-col items-center gap-4 px-4 pt-6 pb-6">
        <GenericHeading headingType="h1" align="text-center">
          Пълните правила на „Град на Лъжите“
        </GenericHeading>
        {/* На телефон PDF-ът в рамката често не се вижда целият, затова има и бутон за сваляне. */}
        {pdf?.url && (
          <a
            href={pdf.url}
            target="_blank"
            rel="noopener noreferrer"
            download
            className="inline-block rounded-[8px] bg-primaryYellow px-6 py-3 font-georgia font-[700] text-[#2d2d2d] hover:opacity-90"
          >
            {button || 'Изтегли пълните правила'}
          </a>
        )}
      </div>
      <div className="w-full h-full min-h-[80vh]">
        <iframe src={pdf.url as string} title="PDF" className="w-full min-h-[80svh] border-0" />
      </div>
    </section>
  )
}
