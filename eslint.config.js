import eslint from '@eslint/js'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['dist/**', 'node_modules/**', 'src/data/*.json', 'src/geo/*.json'] },
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
)
