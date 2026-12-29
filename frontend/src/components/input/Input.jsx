import React, { useState } from "react";
import { TextField, IconButton, InputAdornment } from "@mui/material";
import { Field } from "formik";
import { Visibility, VisibilityOff } from "@mui/icons-material";
import "./Input.css";

function Input({ name, label, type = "text", ...props }) {
    const [showPassword, setShowPassword] = useState(false);

    const handleTogglePassword = () => {
        setShowPassword((prev) => !prev);
    };

    return (
        <div style={{ marginBottom: "16px" }}>
            <Field name={name}>
                {({ field, meta }) => (
                    <TextField
                        {...field}
                        {...props}
                        label={label}
                        type={type === "password" ? (showPassword ? "text" : "password") : type}
                        variant="outlined"
                        fullWidth
                        error={meta.touched && Boolean(meta.error)}
                        helperText={meta.touched && meta.error}
                        className="input"
                        InputProps={
                            type === "password"
                                ? {
                                      endAdornment: (
                                          <InputAdornment position="end">
                                              <IconButton
                                                  onClick={handleTogglePassword}
                                                  edge="end"
                                              >
                                                  {showPassword ? <VisibilityOff /> : <Visibility />}
                                              </IconButton>
                                          </InputAdornment>
                                      ),
                                  }
                                : {}
                        }
                    />
                )}
            </Field>
        </div>
    );
}

export default Input;
