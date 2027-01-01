# Near-death experience source index

Together the two source tables contain 3,934 records. The research section identifies 13 clinical studies, nine individual clinical cases, one retrospective witness account, one scoping review and two measurement papers. The remaining 3,908 entries link to separate narratives in the Near-Death Experience Research Foundation (NDERF) archive. Individual records distinguish a patient interview, an account compared with medical records or witnesses, and a publisher's archive entry.

## Research records

Read the evidence and limitations fields together. In the first AWARE study, researchers checked one participant’s recollection against the defibrillator use and staff roles in the chart. In AWARE II, six of 28 interviewees described a transcendent experience. One selected the auditory stimulus. No participant identified the concealed image. [AWARE](https://pubmed.ncbi.nlm.nih.gov/25301715/) and [AWARE II](https://pubmed.ncbi.nlm.nih.gov/37423492/).

Rows count sources or identifiable accounts. Five of the nine clinical case rows belong to the same Vienna cohort. The AWARE case also appears in the parent study. Several Slovenian papers may follow overlapping groups. Adding the article sample sizes would overcount people. Researchers used different definitions, instruments and interview intervals. [Vienna study](https://pubmed.ncbi.nlm.nih.gov/36902754/) and [scoping review](https://pubmed.ncbi.nlm.nih.gov/38806961/).

## Archive coverage

The archive table stores the filename of each narrative under [Experiences](https://www.nderf.org/Experiences/) and its index filename under [Archives](https://www.nderf.org/Archives/). The source number is the text after the NDE label in the publisher’s index. The source number is a catalog label and may repeat. The research table contains the remaining 26 records with individual evidence and limitations.

The collection examined 53 English-language dated or current archive pages listed in the publisher's sitemap. For admission, an index entry had to have a direct experience link, a title ending in NDE and a category in the form “NDE” plus an identifier. The check then retrieved the individual page, matched its title against the archive entry and checked for an experience description. Titles indicating possible, probable, secondhand or mixed experiences were excluded when detected. The catalog preserves the archive’s public display title and links readers to the original testimony. [NDERF sitemap](https://www.nderf.org/site_index.htm).

Each narrative URL occurs once. An archive URL identifies a published account. The same contributor could submit multiple accounts. Archive numbers and display names can repeat. Source dates on these rows reproduce the date attached to the listing, which may differ from both the archive period and the date of the experience. Two missing or malformed dates are blank. A checked link establishes that the publisher hosts a matching account. Independent witnesses, clinical records, timing and religious interpretation were not verified for these 3,908 entries.

## Research table columns

| Field | Meaning |
| --- | --- |
| record_type | Clinical study, clinical case, retrospective witness account, review or measurement paper. |
| title | Article title or brief case identifier. |
| source_url | Direct link to the record or to the table containing the named case. |
| index_url | Supporting publication, DOI, parent study or critique. |
| source_date | Publication year of the research record. |
| source_label | Study design or kind of corroboration. |
| evidence | What the source documents. |
| limitations | What remains uncertain and where records overlap. |
