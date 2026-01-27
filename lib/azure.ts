// Azure Blob Storage Manager for Audio Files

import { BlobServiceClient, StorageSharedKeyCredential } from "@azure/storage-blob";

// --- Configuration ---
const ACCOUNT_NAME: string = process.env.AZURE_STORAGE_ACCOUNT || "livekitblob";
const AZURE_ACCOUNT_KEY: string = process.env.AZURE_STORAGE_ACCESS_KEY || "8OtrGV9saDBNHeWGN1gFS7wrstpeVY02gPlS6mbr8FW8kdlrbFC6HWyvPb3T1WrC1hh1OF3G+nw7+ASte+dqwg==";
const CONTAINER_NAME: string = process.env.AZURE_STORAGE_CONTAINER || "livekitblob";
const IVR_FOLDER: string = "ivr/";

const sharedKeyCredential = new StorageSharedKeyCredential(ACCOUNT_NAME, AZURE_ACCOUNT_KEY);

const blobServiceClient = new BlobServiceClient(
  `https://${ACCOUNT_NAME}.blob.core.windows.net`,
  sharedKeyCredential
);

const containerClient = blobServiceClient.getContainerClient(CONTAINER_NAME);

/**
 * List all audio files in the container
 */
export async function listAudioFiles(): Promise<{ name: string; blobName: string; size: number; lastModified: Date }[]> {
  try {
    const blobs = containerClient.listBlobsFlat({ prefix: IVR_FOLDER });
    const audioFiles: { name: string; blobName: string; size: number; lastModified: Date }[] = [];
    
    for await (const blob of blobs) {
      // Filter for audio file extensions
      const extension = blob.name.split('.').pop()?.toLowerCase();
      if (extension && ['mp3'].includes(extension)) {
        let displayName = blob.name.replace(IVR_FOLDER, ''); // Remove the folder prefix
        const blobName = displayName; // Keep the full blob name for operations
        
        // Remove timestamp prefix (format: YYYY-MM-DDTHH-MM-SS-SSSZ-originalname)
        const timestampPattern = /^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z-/;
        if (timestampPattern.test(displayName)) {
          displayName = displayName.replace(timestampPattern, '');
        }
        
        audioFiles.push({
          name: displayName, // Display name without timestamp
          blobName: blobName, // Full blob name for operations
          size: blob.properties.contentLength || 0,
          lastModified: blob.properties.lastModified || new Date()
        });
      }
    }
    
    return audioFiles;
  } catch (error) {
    console.error("Error listing audio files:", (error as Error).message);
    throw error;
  }
}

/**
 * Upload an audio file to Azure Blob Storage
 */
export async function uploadAudioFile(file: File, fileName: string): Promise<string> {
  try {
    const fullPath = IVR_FOLDER + fileName;
    const blockBlobClient = containerClient.getBlockBlobClient(fullPath);
    
    // Convert File to Buffer for upload
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    await blockBlobClient.upload(buffer, buffer.length, {
      blobHTTPHeaders: {
        blobContentType: file.type || 'audio/mpeg'
      }
    });
    
    return blockBlobClient.url;
  } catch (error) {
    console.error(`Error uploading audio file ${fileName}:`, (error as Error).message);
    throw error;
  }
}

/**
 * Get audio file stream for playback
 */
export async function getAudioFileStream(fileName: string): Promise<NodeJS.ReadableStream | null> {
  try {
    const fullPath = IVR_FOLDER + fileName;
    const blobClient = containerClient.getBlobClient(fullPath);
    const downloadBlockBlobResponse = await blobClient.download(0);

    if (downloadBlockBlobResponse.readableStreamBody) {
      return downloadBlockBlobResponse.readableStreamBody;
    } else {
      console.log(`Audio file ${fileName} not found.`);
      return null;
    }
  } catch (error) {
    console.error(`Error streaming audio file ${fileName}:`, (error as Error).message);
    throw error;
  }
}

/**
 * Delete an audio file from Azure Blob Storage
 */
export async function deleteAudioFile(fileName: string): Promise<boolean> {
  try {
    const fullPath = IVR_FOLDER + fileName;
    const blockBlobClient = containerClient.getBlockBlobClient(fullPath);
    const deleteResponse = await blockBlobClient.deleteIfExists();
    return deleteResponse.succeeded;
  } catch (error) {
    console.error(`Error deleting audio file ${fileName}:`, (error as Error).message);
    throw error;
  }
}


