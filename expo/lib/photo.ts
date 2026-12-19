// Taking, choosing and shrinking card photos. Both packages have native code, so they load only when the installed
// app has them; an older install gets `photosAvailable === false` and the Scan tab says so.
import { requireOptionalNativeModule } from "expo";
import type * as ManipulatorModule from "expo-image-manipulator";
import type * as PickerModule from "expo-image-picker";
import { Platform } from "react-native";

import { fitWithin } from "./scan-form";

const Picker: typeof PickerModule | null =
  Platform.OS === "web" || requireOptionalNativeModule("ExponentImagePicker") ? require("expo-image-picker") : null;
const Manipulator: typeof ManipulatorModule | null =
  Platform.OS === "web" || requireOptionalNativeModule("ExpoImageManipulator") ? require("expo-image-manipulator") : null;

export const photosAvailable = Picker != null && Manipulator != null;

export type Photo = { uri: string; width: number; height: number };

/** Longest side and JPEG quality: the Vault keeps the larger copy, the AI reads a smaller one. */
export const VAULT_PHOTO = { max: 1280, quality: 0.85 };
export const AI_PHOTO = { max: 900, quality: 0.8 };

// Android's crop screen is locked to a card's 5:7 shape; iPhone's own crop is square only, so it is left off there.
const OPTIONS: PickerModule.ImagePickerOptions = {
  mediaTypes: ["images"],
  quality: 1,
  allowsEditing: Platform.OS === "android",
  aspect: [5, 7],
};

function first(result: PickerModule.ImagePickerResult): Photo | null {
  const asset = result.canceled ? undefined : result.assets[0];
  return asset ? { uri: asset.uri, width: asset.width, height: asset.height } : null;
}

export type CameraAccess = "granted" | "ask" | "denied";

export async function cameraAccess(): Promise<CameraAccess> {
  if (!Picker || Platform.OS === "web") return "granted";
  const permission = await Picker.getCameraPermissionsAsync();
  return permission.granted ? "granted" : permission.canAskAgain ? "ask" : "denied";
}

export async function requestCamera(): Promise<boolean> {
  if (!Picker) return false;
  return (await Picker.requestCameraPermissionsAsync()).granted;
}

/** Null when the person backs out without a photo. */
export async function takePhoto(): Promise<Photo | null> {
  if (!Picker) return null;
  return first(await Picker.launchCameraAsync(OPTIONS));
}

export async function choosePhoto(): Promise<Photo | null> {
  if (!Picker) return null;
  return first(await Picker.launchImageLibraryAsync(OPTIONS));
}

/** A JPEG data URL of the photo, no larger than `size.max` on its longer side. */
export async function photoDataUrl(photo: Photo, size: { max: number; quality: number }): Promise<string> {
  if (!Manipulator) throw new Error("Photos are unavailable");
  const target = fitWithin(photo.width, photo.height, size.max);
  const result = await Manipulator.manipulateAsync(photo.uri, [{ resize: target }], {
    compress: size.quality,
    format: Manipulator.SaveFormat.JPEG,
    base64: true,
  });
  if (!result.base64) throw new Error("This photo could not be read.");
  return `data:image/jpeg;base64,${result.base64.replace(/^data:image\/\w+;base64,/, "")}`;
}
