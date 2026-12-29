# Validation

## Workflow

The file [validate-content](./validate-content.mjs) is a catch-all script triggered by a github action which activates on every pull request on the main branch. Its purpose is to choose the right validator for the file that is currently being added to a specific folder.

## Validation Rules

The file [validation-rules.json](./validation-rules.json) contains a list of folders, extensions and path to validators.

The format of this json file is:

```json
{
  "folder-name": {
    ".extension": "./path/to/validator.mjs"
  }
}
```

The name of the folder is relative to the root of the main branch.
The validator is a path to a `.(m)js` file, that should be relative to the [scripts](../scripts/) folder.
