import type { ProductFormData } from "./ProductsNew";

export const MAX_PRODUCT_DESCRIPTION_LENGTH = 1000;

export const PRICE_INVALID_FORMAT_MESSAGE =
  "Saisissez un prix valide (ex. 1 234,50), sans symbole de devise.";
export const COMPARE_PRICE_INVALID_FORMAT_MESSAGE =
  "Saisissez un prix comparé valide (ex. 1 234,50), sans symbole de devise.";

export const parseProductPrice = (
  value: string,
): number | null => {
  const normalized = value
    .trim()
    .replace(/\s/g, "")
    .replace(",", ".");

  if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized)) {
    return null;
  }

  const amount = Number(normalized);
  return Number.isFinite(amount) ? amount : null;
};

export const validateProductForm = (
  form: ProductFormData,
  {
    imageError,
    digitalFile,
    isEditing,
    existingDigitalFile,
    removeExistingDigitalFile,
  }: {
    imageError?: string;
    digitalFile: File | null;
    isEditing: boolean;
    existingDigitalFile: boolean;
    removeExistingDigitalFile: boolean;
  },
): Record<string, string> => {
  const errors: Record<string, string> = {};

  if (!form.productName.trim()) {
    errors.productName = "Le nom du produit est obligatoire.";
  }

  if (!form.price.trim()) {
    errors.price = "Le prix est obligatoire.";
  } else {
    const price = parseProductPrice(form.price);
    if (price === null) {
      errors.price = PRICE_INVALID_FORMAT_MESSAGE;
    } else if (price < 0) {
      errors.price = "Saisissez un prix valide, supérieur ou égal à zéro.";
    }
  }

  if (form.comparePrice.trim()) {
    const price = parseProductPrice(form.price);
    const comparePrice = parseProductPrice(form.comparePrice);

    if (comparePrice === null) {
      errors.comparePrice = COMPARE_PRICE_INVALID_FORMAT_MESSAGE;
    } else if (comparePrice < 0) {
      errors.comparePrice =
        "Le prix comparé doit être supérieur ou égal à zéro.";
    } else if (price !== null && comparePrice < price) {
      errors.comparePrice =
        "Le prix de comparaison doit être supérieur ou égal au prix de vente.";
    }
  }

  if (form.description.length > MAX_PRODUCT_DESCRIPTION_LENGTH) {
    errors.description = "La description ne peut pas dépasser 1 000 caractères.";
  }

  if (form.productType === "physical") {
    if (form.stock === "") {
      errors.stock = "La quantité en stock est obligatoire.";
    } else {
      const stock = Number(form.stock);
      if (!Number.isSafeInteger(stock) || stock < 0 || stock > 2147483647) {
        errors.stock =
          "Le stock doit être un entier compris entre 0 et 2147483647.";
      }
    }
  }

  for (const [field, label, value] of [
    ["weight", "Le poids", form.weight],
    ["length", "La longueur", form.length],
    ["width", "La largeur", form.width],
    ["height", "La hauteur", form.height],
  ] as const) {
    if (value.trim()) {
      const dimension = Number(value);
      if (!Number.isFinite(dimension) || dimension < 0) {
        errors[field] = `${label} doit être un nombre positif ou nul.`;
      }
    }
  }

  if (imageError) {
    errors.images = imageError;
  }

  if (form.hasOptions) {
    const validOptions = form.optionValues.filter((value) => value.trim());
    if (!form.optionName.trim()) {
      errors.optionName = "Le nom de la déclinaison est obligatoire.";
    }
    if (!validOptions.length) {
      errors.optionValues = "Ajoutez au moins une valeur de déclinaison.";
    }
  }

  if (
    form.productType === "digital" &&
    !digitalFile &&
    (!isEditing || !existingDigitalFile || removeExistingDigitalFile)
  ) {
    errors.digitalFile = "Veuillez sélectionner un fichier numérique.";
  }

  return errors;
};
