import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { Button } from '@inzpro/ui/components/button'
import { CardContent, CardDescription, CardFooter } from '@inzpro/ui/components/card'
import { Link } from '@tanstack/react-router'
import type React from 'react'

type OralFavoritesLinkTileContentProps = { categoryId?: OralQuestionCategoryId }

export const OralFavoritesLinkTileContent: React.FC<OralFavoritesLinkTileContentProps> = ({
  categoryId,
}) => (
  <>
    <CardContent>
      <CardDescription>
        Przejrzyj pytania oznaczone gwiazdką albo ucz się ich w sesji.
      </CardDescription>
    </CardContent>
    <CardFooter className="mt-auto *:flex-1">
      <Button
        variant="border-primary"
        nativeButton={false}
        render={
          categoryId === undefined ? (
            <Link to="/ustny/ulubione" />
          ) : (
            <Link
              to="/ustny/kategoria/$id/ulubione"
              params={{ id: categoryId }}
            />
          )
        }
      >
        Zobacz ulubione
      </Button>
    </CardFooter>
  </>
)
