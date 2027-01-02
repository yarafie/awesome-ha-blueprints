/**
 * Component: Inputs
 * ────────────────────────────────────────────────────────────────
 *
 * Changelog:
 *   • Initial Version (@EPMatt)
 *   - Updated 2025.12.03 (@yarafie):
 *      1. Moved utils.ts → utils/contexts.ts
 *      2. Added variant + version resolution for controllers
 *      3. Added backward compatibility for blueprint YAMLs using "inputs:" instead of "input:"
 *   - Updated 2026.01.11 (@yarafie):
 *      4. Migrated to library / release / version–aware tree
 *      5. Aligned with libraryContexts (no filesystem scanning)
 *      6. Version resolution via URL + release changelog.json
 *      7. LOCKED: URL-version reactive component
 * ────────────────────────────────────────────────────────────────
 */
import React, { useEffect, useState } from 'react'
import { blueprintsContext } from '@src/utils/libraryContexts'
import { useLocation } from '@docusaurus/router'
import useBaseUrl from '@docusaurus/useBaseUrl'
import {
  loadReleaseVersions,
  resolveReleaseVersion,
} from '@src/utils/blueprintVersion'
import yaml from 'yaml'
import Input, { BlueprintInput } from './Input'
import InputSection from './InputSection'

interface InputsProps {
  category: string
  id: string
  library: string
  release: string
}

interface InputSectionType {
  name: string
  description?: string
  collapsed?: boolean
  input: Record<string, BlueprintInput>
}

interface BlueprintMetadata {
  blueprint: {
    input?: Record<string, BlueprintInput | InputSectionType>
    inputs?: Record<string, BlueprintInput | InputSectionType> // legacy support
  }
}

const Inputs: React.FC<InputsProps> = ({ category, id, library, release }) => {
  const { pathname, search } = useLocation()
  const releasePath = useBaseUrl(
    `/docs/blueprints/${category}/${id}/${library}/${release}`,
  )
  const [inputs, setInputs] = useState<
    Record<string, BlueprintInput | InputSectionType>
  >({})

  useEffect(() => {
    try {
      const result = loadReleaseVersions(category, id, library, release)
      if (!result) {
        setInputs({})
        return
      }
      const resolvedVersion = resolveReleaseVersion(
        result,
        pathname,
        search,
        releasePath,
      )

      const yamlPath = `./${category}/${id}/${library}/${release}/${resolvedVersion}/${id}.yaml`
      const fileContent = blueprintsContext(yamlPath)
      const parsed = yaml.parse(fileContent) as BlueprintMetadata

      const blueprintRoot = parsed.blueprint || {}
      const normalizedInputs =
        blueprintRoot.input ??
        blueprintRoot.inputs ?? // legacy fallback
        {}

      setInputs(normalizedInputs)
    } catch (error) {
      console.error('Error fetching blueprint inputs:', error)
      setInputs({})
    }
  }, [category, id, library, release, pathname, search, releasePath])

  return (
    <div className='blueprint-inputs'>
      {Object.entries(inputs).map(([key, input]) => {
        if ('input' in input) {
          return (
            <InputSection
              key={key}
              name={input.name}
              description={input.description}
              collapsed={input.collapsed}
              input={input.input}
            />
          )
        }
        return <Input key={key} inputData={input} />
      })}
    </div>
  )
}

export default Inputs
