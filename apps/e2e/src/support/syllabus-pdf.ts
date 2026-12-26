import { PDFDocument, StandardFonts } from 'pdf-lib'

const columns = ['Kb', 'ID', 'IM', 'IKl', 'IKz', 'IH', 'IW', 'IT', 'IS', 'IE']

const columnX = (index: number) => 346 + index * 23

type ListedStandard = {
  readonly number: number
  readonly title: string
  readonly designation: string
  readonly appliesToStructuralConstruction: boolean
}

export const standardsSyllabusPdf = async (standards: ReadonlyArray<ListedStandard>) => {
  const document = await PDFDocument.create()
  const font = await document.embedFont(StandardFonts.Helvetica)
  const page = document.addPage([595, 842])
  const write = (text: string, x: number, y: number) => page.drawText(text, { x, y, font, size: 8 })

  for (const [index, name] of columns.entries()) {
    write(name, columnX(index), 757)
  }

  for (const [index, number] of ['1', '2', '3'].entries()) {
    write(number, 47 + index * 80, 742)
  }

  for (const [index, standard] of standards.entries()) {
    const y = 700 - index * 60

    write(String(index + 1), 47, y)
    write('PN', 71, y)
    write(String(standard.number), 92, y)
    write(standard.title, 128, y)
    write(standard.designation, 128, y - 12)

    if (standard.appliesToStructuralConstruction) {
      write('W', columnX(0), y + 3)
    }
  }

  write('Stan prawny na 01.01.2027 r.', 249, 30)

  return Buffer.from(await document.save())
}
