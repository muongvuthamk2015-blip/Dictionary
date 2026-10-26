# របៀបបន្ថែមទិន្នន័យវចនានុក្រមរាប់ពាន់ពាក្យ (How to add thousands of words)

ដើម្បីបន្ថែមពាក្យរាប់ម៉ឺន/រាប់ពាន់ពាក្យចូលទៅក្នុងវចនានុក្រមនេះ៖

### ជំហានទី ១៖ ទាញយកទិន្នន័យ (Download CSV)
1. បើក Browser របស់អ្នក រួចចូលទៅកាន់តំណភ្ជាប់នេះ៖
   👉 **https://huggingface.co/datasets/mrrtmob/english-khmer-dictionary/resolve/main/dictionary.csv**
   *(ទិន្នន័យនេះមានជាង **170,000 ពាក្យ** ជាមួយការបកប្រែ ថ្នាក់ពាក្យ និងឧទាហរណ៍ ក្រោមអាជ្ញាប័ណ្ណសេរី CC-BY-4.0)*
2. ចុច Save / Download ឯកសារនោះ។

---

### ជំហានទី ២៖ ដាក់ឯកសារចូលទៅក្នុង Folder គម្រោង
ចម្លង (Copy) ឯកសារ `dictionary.csv` ដែលបានទាញយករួច យកមកដាក់ក្នុង Folder៖
📂 `d:\English khmer dic\data-source\`

ឈ្មោះពេញលេញនៃឯកសារគឺ៖  
`d:\English khmer dic\data-source\dictionary.csv`

---

### ជំហានទី ៣៖ រត់ស្គ្រីបនាំចូល (Run Import Script)
បើក Command Prompt (cmd) ឬ PowerShell នៅក្នុង `d:\English khmer dic` រួចវាយបញ្ជា៖

```powershell
node tools/import-csv.js
```

ស្គ្រីបនឹងដំណើរការបំប្លែងទិន្នន័យយ៉ាងស្វ័យប្រវត្តទៅជា shards តាមអក្សរ A-Z នៅក្នុង `src/data/shards/` ដែលធ្វើឲ្យគេហទំព័រដើរលឿនបំផុត មិនគាំងទោះបីជាមានជាង 170,000 ពាក្យក៏ដោយ!

---

### ជំហានទី ៤៖ បើកប្រើប្រាស់
- ចុចបើក `index.html` ជាការស្រេច! អ្នកនឹងឃើញចំនួនពាក្យកើនឡើងជាង **170,000 ពាក្យ** ភ្លាមៗ។
