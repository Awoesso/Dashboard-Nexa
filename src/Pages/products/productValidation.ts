import type { ProductFormData } from "./ProductsNew";

export const MAX_PRODUCT_DESCRIPTION_LENGTH = 1000;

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
    const price = Number(form.price.replace(/\s/g, ""));
    if (!Number.isFinite(price) || price < 0) {
      errors.price = "Saisissez un prix valide, supérieur ou égal à zéro.";
    }
  }

  if (form.comparePrice.trim()) {
    const price = Number(form.price.replace(/\s/g, ""));
    const comparePrice = Number(form.comparePrice.replace(/\s/g, ""));

    if (!Number.isFinite(comparePrice) || comparePrice < 0) {
      errors.comparePrice = "Saisissez un prix de comparaison valide.";
    } else if (Number.isFinite(price) && comparePrice < price) {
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
