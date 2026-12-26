export type LegalBlock =
  | { readonly kind: "paragraph"; readonly text: string }
  | { readonly kind: "list"; readonly items: readonly string[] }
  | {
      readonly kind: "linked";
      readonly lead: string;
      readonly href: string;
      readonly label: string;
    }
  | { readonly kind: "revision"; readonly text: string };

export interface LegalPage {
  readonly title: string;
  readonly intro: string;
  readonly sections: readonly {
    readonly heading: string;
    readonly blocks: readonly LegalBlock[];
  }[];
}
