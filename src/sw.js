// Build-only integration checkpoint. Registration and caching arrive in 2.04.
const manifest = self.__WB_MANIFEST
if (!Array.isArray(manifest)) throw new Error('Missing precache manifest')
