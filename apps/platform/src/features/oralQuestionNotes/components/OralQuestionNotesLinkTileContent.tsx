import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { Button } from '@inzpro/ui/components/button'
import { CardContent, CardDescription, CardFooter } from '@inzpro/ui/components/card'
import { Link } from '@tanstack/react-router'
import type React from 'react'

type OralQuestionNotesLinkTileContentProps = { categoryId?: OralQuestionCategoryId }

export const OralQuestionNotesLinkTileContent: React.FC<OralQuestionNotesLinkTileContentProps> = ({
  categoryId,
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
          categoryId === undefined ? (
            <Link to="/ustny/notatki" />
          ) : (
            <Link
              to="/ustny/kategoria/$id/notatki"
              params={{ id: categoryId }}
            />
          )
        }
      >
        Zobacz notatki
      </Button>
    </CardFooter>
  </>
)
