import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Button } from '@inzpro/ui/components/button'
import { CardContent, CardDescription, CardFooter } from '@inzpro/ui/components/card'
import { Link } from '@tanstack/react-router'
import type React from 'react'

type QuestionNotesLinkTileContentProps = { documentId?: ReferenceDocumentId }

export const QuestionNotesLinkTileContent: React.FC<QuestionNotesLinkTileContentProps> = ({
  documentId,
}) => (
  <>
    <CardContent>
      <CardDescription>Przejrzyj, popraw albo usuń swoje notatki do pytań.</CardDescription>
    </CardContent>
    <CardFooter className="mt-auto *:flex-1">
      <Button
        variant="border-primary"
        nativeButton={false}
        render={
          documentId === undefined ? (
            <Link to="/pisemny/notatki" />
          ) : (
            <Link
              to="/pisemny/kategoria/$id/notatki"
              params={{ id: documentId }}
            />
          )
        }
      >
        Zobacz notatki
      </Button>
    </CardFooter>
  </>
)
