use serde::{Deserialize, Serialize};
use wasm_bindgen::prelude::*;

#[derive(Debug, Deserialize, Serialize)]
pub struct BadgeLayout {
    pub width: f64,
    pub height: f64,
    pub elements: Vec<String>,
}

pub fn validate_layout(layout: &str) -> Result<String, String> {
    let parsed: BadgeLayout =
        serde_json::from_str(layout).map_err(|error| error.to_string())?;
    if parsed.width <= 0.0 || parsed.height <= 0.0 {
        return Err("width and height must be positive".to_string());
    }
    serde_json::to_string(&parsed).map_err(|error| error.to_string())
}

#[wasm_bindgen]
pub fn validate_layout_wasm(layout: &str) -> Result<String, JsValue> {
    validate_layout(layout).map_err(|error| JsValue::from_str(&error))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_badge_layout() {
        let layout = r#"{"width":10,"height":5,"elements":["name"]}"#;
        let result = validate_layout(layout).expect("valid layout");
        assert!(result.contains("name"));
    }

    #[test]
    fn rejects_invalid_dimensions() {
        let layout = r#"{"width":0,"height":5,"elements":[]}"#;
        assert!(validate_layout(layout).is_err());
    }
}
