package com.example.hanafuda.exceptions;

//para lançar exceções personalizadas
public class CustomException extends RuntimeException{
    
    public CustomException(String message){
        super(message);
    }

}
