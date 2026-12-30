package com.example.hanafuda.services;

import java.io.IOException;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.cloudinary.Cloudinary;

@Service
public class ImageUploadService {

    private final Cloudinary cloudinary;

    public ImageUploadService(Cloudinary cloudinary) {
        this.cloudinary = cloudinary;
    }

    public String uploadImage(String userId, MultipartFile file) throws IOException {
        Map<String, Object> options = Map.of(
                "folder", "users/" + userId,
                "public_id", "avatar",
                "overwrite", true,
                "resource_type", "image"
        );

        Map uploadResult = cloudinary.uploader()
                .upload(file.getBytes(), options);

        return uploadResult.get("secure_url").toString();
    }

    public String uploadTempUserImage(MultipartFile file) throws IOException {
        Map<String, Object> options = Map.of(
                "folder", "users/temp",
                "timeout", 10000,
                "resource_type", "image"
        );

        Map uploadResult = cloudinary.uploader()
                .upload(file.getBytes(), options);

        return uploadResult.get("secure_url").toString();
    }

    public String uploadExternalImage(String ownerId, String imageUrl) throws IOException {
        Map<String, Object> options = Map.of(
                "folder", "users/" + ownerId,
                "public_id", "avatar_external",
                "overwrite", true,
                "resource_type", "image"
        );

        Map uploadResult = cloudinary.uploader().upload(imageUrl, options);
        return uploadResult.get("secure_url").toString();
    }

}
