import { productPhotoSources } from "./product-photo-sources";

const PHOTO_FOLDER = "https://ucdpmpwnvwzujqlhldci.supabase.co/storage/v1/object/public/amoli-product-photos/3e7a1a2f-dccb-4a68-9030-5c3fe8bb514a/";
const publishedPhotos = new Set([
  "3dfb74d8-2904-535a-89c9-f1139964f657",
  "313dd1eb-b661-56c7-b896-1d8d9bcfa173",
  "087beeba-382f-52ff-8939-1c730e80db93",
  "7eafe38b-6ecc-5a65-9025-7983e7dfb4d7",
  "e65469ae-0ab4-5774-acf6-e311d723178c",
  "d834c2aa-083b-59bf-99bb-aed227b0ae9d",
  "607bc7dd-3912-5374-ae20-28e3afd5a8e3",
  "acaf0183-408e-5c18-a764-e7bc10a8325f",
  "c671d2f2-30e6-5999-8850-1930d9978530",
  "0d7bc136-afe7-51be-b1c7-7a6bd4af0ac1",
  "3f0505ab-cbf2-51d4-970a-53fcf022ee41",
  "7fc1201c-86d9-5073-b6ef-fc7063b0e1f7",
  "2caf00cb-d5dc-53f0-9b44-a269ee3901fe",
  "25642851-edf6-592b-9e20-7061e14d3976",
  "02f1f5fb-c0a6-5eb9-a122-0951e02872bc",
  "88aa8095-7dcc-52bd-b678-87898d34c0ef",
  "6739c316-978a-5747-8021-a972cbccd979",
  "5b35945f-6c1b-57bb-9a81-e2b6dc1e5f85",
  "20f152c2-a93e-5844-a7f9-d27ea7a22b2c",
  "9baca137-2526-5b62-bc96-9827762d93d7",
  "d6c98a74-8f3a-50c1-aa16-5eca50e283d4",
  "bd28c6a2-a990-533f-b28d-87c64ee31cc7",
  "03013ca8-128a-5e7c-b5a1-415596c0b2a0",
  "75f06c7c-6490-5280-8e7a-9aba5db50812",
  "5bdcd609-a0c8-597e-b6d7-5eb5a32cf127",
  "df2b2123-c4e9-5977-9cb4-f4ded6b3adc3",
  "062bd722-a8f2-5937-854b-322f2fccbed1",
  "4e299da7-de4a-5ed0-a0e2-26bbad641a27",
  "a26df742-737b-5f35-91ff-20af21d085a6",
  "e9b84384-19af-5cc1-8ad1-262d8c65883a",
  "fd2844b9-f472-56df-9184-31f22fd23cf2",
  "f4dcb394-c9c6-5079-b79f-7b6115f25230",
  "a9405331-2d06-599c-8e3f-f16542717125",
  "c922d2cc-2b09-5f72-9aab-84b7c8d02376",
  "c9810283-3ad7-56e5-8f4d-d4d535e27707",
  "9cc899cf-3cea-54e0-b4f0-96a86b0cdb36",
  "3dfc2059-412b-4202-b560-96c367ee1668",
  "c4cf88b7-85c3-4897-b223-0e6094c831c1",
  "d376cee3-f66f-4e7e-abf9-367ea1de8233",
  "cba7ee16-1d9e-4580-860c-84475f1d867a",
  "13cd6e13-ae7c-46d5-a599-8a7f6ca045a7",
]);

export function galleryProductPhoto(src?: string) {
  if (!src) return undefined;
  if (src.startsWith(PHOTO_FOLDER)) {
    const [id, dimensions, filename] = src.slice(PHOTO_FOLDER.length).split("/");
    if (publishedPhotos.has(id) && dimensions && filename === "full.jpg") {
      const preview = PHOTO_FOLDER + "desktop-v1-" + id;
      return {
        src: preview + "-640.webp",
        srcSet: `${preview}-640.webp 640w, ${preview}-1280.webp 1280w`,
      };
    }
  }

  const storage = productPhotoSources(src);
  if (!storage?.gallerySrcSet) return undefined;
  const firstVariant = storage.gallerySrcSet.split(" ")[0];
  return { src: firstVariant, srcSet: storage.gallerySrcSet };
}
