FROM postgres:19-alpine AS dictionary
WORKDIR /tmp
ADD --checksum=sha256:a5b9673e812930ab8ef6b8a28125f80834ca4dee61bc60a6812ea03646cbbf92 https://sjp.pl/sl/ort/sjp-hunspell-pl-20261204.zip sjp.zip
RUN set -eu; unzip sjp.zip pl_PL.zip; unzip pl_PL.zip; \
    mkdir /dictionary; \
    for file in dic aff; do \
      iconv -f ISO-8859-2 -t UTF-8 "pl_PL.$file" > converted; \
      sed 's/ISO8859-2/UTF-8/g;s/ą/a/g;s/ć/c/g;s/ę/e/g;s/ł/l/g;s/ń/n/g;s/ó/o/g;s/ś/s/g;s/ź/z/g;s/ż/z/g' converted > "$file"; \
    done; \
    tail -n +2 dic > /dictionary/polish.dict; mv aff /dictionary/polish.affix

FROM postgres:19-alpine
COPY --from=dictionary /dictionary/ /usr/local/share/postgresql/tsearch_data/
COPY polish.stop /usr/local/share/postgresql/tsearch_data/
COPY README.md README_pl_PL.txt /usr/local/share/doc/sjp/
